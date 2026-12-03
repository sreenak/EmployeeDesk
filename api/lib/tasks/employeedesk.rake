namespace :employeedesk do
  desc "Seed employees only if the table is empty (used on container start)"
  task seed_if_empty: :environment do
    Country.sync_reference!
    if Employee.exists?
      puts "Employees already present (#{Employee.count}); skipping seed"
    else
      result = Seeding::Loader.call(count: ENV.fetch("SEED_COUNT", 10_000))
      puts "Seeded #{result.count} employees in #{result.seconds}s"
    end
  end

  desc "Compare seeding strategies (row-by-row create!, insert_all, COPY). Destroys employee data."
  task seed_benchmark: :environment do
    require "benchmark"
    count = Integer(ENV.fetch("SEED_COUNT", 10_000))
    rates = (Country.sync_reference! && Country.pluck(:code, :usd_per_unit).to_h { |c, r| [c, r.to_f] })
    gen = lambda do
      Seeding::EmployeeGenerator.from_files(
        first_names_path: Seeding::Loader::DATA_DIR.join("first_names.txt"),
        last_names_path: Seeding::Loader::DATA_DIR.join("last_names.txt"), usd_rates: rates
      )
    end
    reset = -> { ActiveRecord::Base.connection.execute("TRUNCATE employees RESTART IDENTITY") }

    results = {}
    results["generate rows only (no database)"] = Benchmark.realtime { gen.().each(count).to_a }

    reset.()
    sample = [count, 1_000].min
    t = Benchmark.realtime do
      ActiveRecord::Base.transaction { gen.().each(sample) { |row| Employee.create!(row.to_h) } }
    end
    results["create! per row (#{sample} rows, extrapolated)"] = t * count / sample

    reset.()
    results["insert_all, batches of 1,000"] = Benchmark.realtime do
      now = Time.current
      gen.().each(count).each_slice(1_000) do |rows|
        Employee.insert_all(rows.map { |r| r.to_h.merge(created_at: now, updated_at: now) })
      end
    end

    results["COPY (Seeding::Loader)"] = Seeding::Loader.call(count: count).seconds

    width = results.keys.map(&:length).max
    puts "Seeding #{count} employees"
    results.each { |name, secs| puts format("  %-#{width}s %8.3fs", name, secs) }
  end
end
