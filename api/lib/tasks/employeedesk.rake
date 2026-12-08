namespace :employeedesk do
  desc "Seed employees only if the table is empty (used on container start)"
  task seed_if_empty: :environment do
    Country.sync_reference!
    HrUser.ensure_demo!
    if Employee.exists?
      puts "Employees already present (#{Employee.count}); skipping seed"
    else
      result = Seeding::Loader.call(count: ENV.fetch("SEED_COUNT", 10_000))
      puts "Seeded #{result.count} employees and #{result.attendance_months} attendance months in #{result.seconds}s"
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
    reset = -> { ActiveRecord::Base.connection.execute("TRUNCATE attendance_months, employees RESTART IDENTITY") }
    # The ORM strategies insert employees only (no ids or reporting lines,
    # which need the whole set); COPY also loads reporting lines and attendance.
    plain = ->(row) { row.to_h.except(:id, :manager_id) }

    results = {}
    results["generate rows only (no database)"] = Benchmark.realtime { gen.().each(count).to_a }

    reset.()
    sample = [count, 1_000].min
    t = Benchmark.realtime do
      ActiveRecord::Base.transaction { gen.().each(sample) { |row| Employee.create!(plain.(row)) } }
    end
    results["create! per row (#{sample} rows, extrapolated)"] = t * count / sample

    reset.()
    results["insert_all, batches of 1,000"] = Benchmark.realtime do
      now = Time.current
      gen.().each(count).each_slice(1_000) do |rows|
        Employee.insert_all(rows.map { |r| plain.(r).merge(created_at: now, updated_at: now) })
      end
      DataVersion.bump!
    end

    loaded = Seeding::Loader.call(count: count)
    results["COPY (Seeding::Loader, + reporting lines, #{loaded.attendance_months} attendance months)"] = loaded.seconds

    width = results.keys.map(&:length).max
    puts "Seeding #{count} employees"
    results.each { |name, secs| puts format("  %-#{width}s %8.3fs", name, secs) }
  end
end

namespace :employeedesk do
  desc "Time every read endpoint in-process: uncached, cached, and 304 revalidation (RUNS, default 30)"
  task benchmark_api: :environment do
    require "benchmark"
    runs = Integer(ENV.fetch("RUNS", 30))
    session = ActionDispatch::Integration::Session.new(Rails.application)
    session.host! "localhost"
    first_id = Employee.minimum(:id)
    paths = {
      "overview" => "/api/insights/overview",
      "country + job title" => "/api/insights/countries/IN?job_title=Software%20Engineer",
      "compare role" => "/api/insights/roles?job_title=Software%20Engineer",
      "pay review" => "/api/insights/pay_review?direction=below&limit=25",
      "employees page 1" => "/api/employees",
      "employees search" => "/api/employees?q=kim",
      "employees filter+sort p10" => "/api/employees?country=IN&sort=salary&direction=desc&page=10",
      "employee detail" => "/api/employees/#{first_id}",
      "meta" => "/api/meta"
    }
    median = ->(times) { times.sort[times.size / 2] }
    time = ->(&blk) { Benchmark.realtime(&blk) * 1000 }

    puts format("%-28s %11s %11s %11s %9s %9s", "endpoint", "uncached ms", "cached ms", "304 ms", "JSON KB", "gzip KB")
    paths.each do |name, path|
      3.times { session.get(path) }
      uncached = Array.new(runs) { Rails.cache.clear; time.() { session.get(path) } }
      session.get(path)
      etag = session.response.headers["ETag"]
      raw = session.response.body.bytesize / 1024.0
      cached = Array.new(runs) { time.() { session.get(path) } }
      not_modified = Array.new(runs) { time.() { session.get(path, headers: { "If-None-Match" => etag }) } }
      session.get(path, headers: { "Accept-Encoding" => "gzip" })
      gzip = session.response.body.bytesize / 1024.0
      puts format("%-28s %11.1f %11.1f %11.1f %9.1f %9.1f", name, median.(uncached), median.(cached), median.(not_modified), raw, gzip)
    end
  end
end
