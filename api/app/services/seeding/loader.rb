require "csv"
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

    Result = Struct.new(:count, :seconds, keyword_init: true)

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
          connection.execute("TRUNCATE employees RESTART IDENTITY")
          copy_rows(generator)
          DataVersion.bump! # COPY bypasses model callbacks
        end
        connection.execute("ANALYZE employees") # fresh planner statistics for the insight queries
      end
      Result.new(count: Employee.count, seconds: seconds.round(3))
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

    def copy_rows(generator)
      raw = connection.raw_connection
      sql = "COPY employees (#{COLUMNS.join(', ')}) FROM STDIN WITH (FORMAT csv)"
      raw.copy_data(sql) do
        generator.each(@count) { |row| raw.put_copy_data(CSV.generate_line(row.to_a)) }
      end
    end
  end
end
