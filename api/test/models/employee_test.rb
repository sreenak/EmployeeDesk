require "test_helper"

class EmployeeTest < ActiveSupport::TestCase
  test "valid with the required attributes" do
    assert build_employee.valid?
  end

  test "requires name, job title, department, email, salary and hire date" do
    employee = Employee.new(country_code: "IN")
    refute employee.valid?
    %i[full_name job_title department email salary hired_on].each do |field|
      assert employee.errors.key?(field), "expected an error on #{field}"
    end
  end

  test "requires a known country" do
    employee = build_employee(country_code: "XX")
    refute employee.valid?
    assert employee.errors.key?(:country)
  end

  test "salary must be a positive whole number" do
    refute build_employee(salary: 0).valid?
    refute build_employee(salary: -5).valid?
    refute build_employee(salary: 1500.5).valid?
    assert build_employee(salary: 1).valid?
  end

  test "email must look like an email and be unique regardless of case" do
    refute build_employee(email: "not-an-email").valid?

    create_employee(email: "Asha.Rao@employeedesk.test")
    duplicate = build_employee(email: "asha.rao@EMPLOYEEDESK.test")
    refute duplicate.valid?
    assert_includes duplicate.errors[:email], "has already been taken"
  end

  test "hire date cannot be in the future" do
    employee = build_employee(hired_on: Date.current + 1)
    refute employee.valid?
    assert_includes employee.errors[:hired_on], "can't be in the future"
  end

  test "employment type must be full_time or contractor" do
    refute build_employee(employment_type: "intern").valid?
    assert build_employee(employment_type: "contractor").valid?
  end

  test "normalises whitespace, email case and country code" do
    employee = create_employee(full_name: "  Asha   Rao ", email: " ASHA@EmployeeDesk.Test ", country_code: "in",
                               job_title: " Data  Analyst ")
    assert_equal "Asha Rao", employee.full_name
    assert_equal "asha@employeedesk.test", employee.email
    assert_equal "IN", employee.country_code
    assert_equal "Data Analyst", employee.job_title
  end

  test "the database assigns a readable employee code" do
    employee = create_employee.reload
    assert_equal format("EMP-%06d", employee.id), employee.employee_code
  end

  test "currency and USD salary come from the country" do
    employee = build_employee(country_code: "IN", salary: 1_000_000)
    assert_equal "INR", employee.currency
    assert_equal 12_000, employee.salary_usd # 1,000,000 INR x 0.012
  end

  test "search matches name, email or code, case-insensitively" do
    asha = create_employee(full_name: "Asha Rao")
    create_employee(full_name: "Liam Chen")
    assert_equal [asha], Employee.search("asha").to_a
    assert_equal [asha], Employee.search(asha.email.upcase).to_a
    assert_equal [asha], Employee.search(asha.reload.employee_code).to_a
    assert_equal 2, Employee.search("").count
  end

  test "an employee code finds exactly that person, in any common format" do
    asha = create_employee(full_name: "Asha Rao")
    code_number = asha.id
    ["EMP-#{format('%06d', code_number)}", "emp#{code_number}", code_number.to_s].each do |term|
      assert_equal [asha], Employee.search(term).to_a, "searching #{term.inspect}"
    end
  end

  test "data version increases on create, update and delete, and never repeats" do
    v1 = Employee.data_version
    employee = create_employee
    v2 = Employee.data_version
    employee.update!(salary: employee.salary + 1)
    v3 = Employee.data_version
    employee.destroy!
    v4 = Employee.data_version
    assert_equal [v1, v2, v3, v4], [v1, v2, v3, v4].sort
    assert_equal 4, [v1, v2, v3, v4].uniq.size
  end

  test "search treats % and _ literally" do
    create_employee(full_name: "Asha Rao")
    assert_empty Employee.search("%").to_a
  end
end
