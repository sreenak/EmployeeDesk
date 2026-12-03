require "test_helper"

class SeedingLoaderTest < ActiveSupport::TestCase
  test "loads exactly the requested number of employees with generated codes" do
    result = Seeding::Loader.call(count: 250, seed: 3)

    assert_equal 250, result.count
    assert_equal 250, Employee.count
    assert_equal "EMP-000001", Employee.order(:id).first.employee_code
    assert_equal "EMP-000250", Employee.order(:id).last.employee_code
  end

  test "is idempotent: running twice leaves the same data, not double" do
    Seeding::Loader.call(count: 100, seed: 3)
    first_run = Employee.order(:id).pluck(:employee_code, :full_name, :salary)
    Seeding::Loader.call(count: 100, seed: 3)

    assert_equal 100, Employee.count
    assert_equal first_run, Employee.order(:id).pluck(:employee_code, :full_name, :salary)
  end

  test "bumps the data version so cached insights are refreshed" do
    before = DataVersion.current
    Seeding::Loader.call(count: 10)
    assert_operator DataVersion.current, :>, before
  end

  test "uses the name files" do
    Seeding::Loader.call(count: 50)
    first_names = File.readlines(Seeding::Loader::DATA_DIR.join("first_names.txt"), chomp: true)
    assert(Employee.pluck(:full_name).all? { |n| first_names.include?(n.split(" ").first) })
  end

  test "loads reporting lines and attendance, and new employees still get fresh ids" do
    result = Seeding::Loader.call(count: 300, seed: 3)

    assert_operator result.attendance_months, :>, 300
    teams = Employee.distinct.pluck(:country_code, :department).size
    assert_equal teams, Employee.where(manager_id: nil).count # one head per country + department
    assert_equal 0, Employee.where.not(manager_id: nil).where.missing(:manager).count
    assert_equal 301, create_employee.id # the id sequence moved past the copied ids
  end

  test "the CSV encoder quotes only when needed and writes nil as NULL" do
    assert_equal %(1,"Rao, Asha","say ""hi""",,2026-11-01\n),
                 Seeding::Loader.csv_line([1, "Rao, Asha", 'say "hi"', nil, Date.new(2026, 11, 1)])
  end
end
