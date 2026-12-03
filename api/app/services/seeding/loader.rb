require "benchmark"

module Seeding
  # Loads generated employees into Postgres with COPY: one streamed statement
  # instead of 10,000 INSERTs (see docs/performance.md for measurements).
  #
  # Idempotent and safe to run repeatedly: reference data is upserted, the
  # employees table is truncated and refilled inside one transaction, so a
  # failed run leaves the previous data untouched.
  class Loader
    DATA_DIR = Rails.root.join("db/seeds/data")
    COLUMNS = Seeding::EmployeeGenerator::Row.members.freeze
    ATTENDANCE_COLUMNS = Seeding::AttendanceGenerator::Row.members.freeze

    Result = Struct.new(:count, :attendance_months, :seconds, keyword_init: true)

    def self.call(...) = new(...).call

    def initialize(count: 10_000, seed: 42, first_names_path: DATA_DIR.join("first_names.txt"),
                   last_names_path: DATA_DIR.join("last_names.txt"))
      @count = Integer(count)
      @seed = Integer(seed)
      @first_names_path = first_names_path
      @last_names_path = last_names_path
    end

    def call
      seconds = Benchmark.realtime do
        ActiveRecord::Base.transaction do
          Country.sync_reference!
          connection.execute("TRUNCATE attendance_months, employees RESTART IDENTITY")
          employees = generator.each(@count).to_a
          copy("employees", COLUMNS, employees)
          # ids were supplied explicitly, so move the sequence past them
          connection.execute("SELECT setval(pg_get_serial_sequence('employees', 'id'), " \
                             "GREATEST((SELECT MAX(id) FROM employees), 1))")
          copy("attendance_months", ATTENDANCE_COLUMNS, attendance_generator.each(employees))
          DataVersion.bump! # COPY bypasses model callbacks
        end
        # fresh planner statistics for the insight queries
        connection.execute("ANALYZE employees")
        connection.execute("ANALYZE attendance_months")
      end
      Result.new(count: Employee.count, attendance_months: AttendanceMonth.count, seconds: seconds.round(3))
    end

    private

    def connection = ActiveRecord::Base.connection

    def generator
      EmployeeGenerator.from_files(
        first_names_path: @first_names_path, last_names_path: @last_names_path,
        usd_rates: Country.pluck(:code, :usd_per_unit).to_h { |code, rate| [code, rate.to_f] },
        seed: @seed
      )
    end

    def attendance_generator
      AttendanceGenerator.new(leave_days: Country.pluck(:code, :annual_leave_days).to_h, seed: @seed)
    end

    # One streamed COPY per table. Foreign keys (including manager_id pointing
    # at rows later in the same COPY) are checked at the end of the statement.
    def copy(table, columns, rows)
      raw = connection.raw_connection
      raw.copy_data("COPY #{table} (#{columns.join(', ')}) FROM STDIN WITH (FORMAT csv)") do
        rows.each { |row| raw.put_copy_data(self.class.csv_line(row.to_a)) }
      end
    end

    # A minimal CSV encoder: CSV.generate_line costs ~13 µs a row, which was
    # most of the seed time once attendance added 100k+ rows. Values are
    # quoted only when they contain a delimiter; nil becomes an unquoted empty
    # field, which COPY reads as NULL.
    NEEDS_QUOTES = /[",\r\n]/
    def self.csv_line(values)
      values.map do |v|
        next "" if v.nil?

        text = v.to_s
        text.match?(NEEDS_QUOTES) ? %("#{text.gsub('"', '""')}") : text
      end.join(",") << "\n"
    end
  end
end
