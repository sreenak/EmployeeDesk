# bin/rails db:seed  — reference data + 10,000 employees (deterministic).
# Override with SEED_COUNT / SEED_RANDOM, e.g. SEED_COUNT=50000 bin/rails db:seed
result = Seeding::Loader.call(count: ENV.fetch("SEED_COUNT", 10_000), seed: ENV.fetch("SEED_RANDOM", 42))
puts "Seeded #{result.count} employees and #{result.attendance_months} attendance months in #{result.seconds}s"

hr = HrUser.ensure_demo!
puts "HR sign-in: #{hr.email} (password from HR_DEMO_PASSWORD, default employeedesk-demo)"
