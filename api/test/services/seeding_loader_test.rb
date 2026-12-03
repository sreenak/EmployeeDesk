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
end
