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

  test "work mode, allowances and bonus target are validated" do
    refute build_employee(work_mode: "moon").valid?
    refute build_employee(allowances: -1).valid?
    refute build_employee(bonus_target_percent: 101).valid?
    assert build_employee(work_mode: "remote", allowances: 0, bonus_target_percent: 100).valid?
  end

  test "a manager must exist and can't be the employee" do
    refute build_employee(manager_id: 999_999).valid?

    asha = create_employee
    asha.manager_id = asha.id
    refute asha.valid?
    assert_includes asha.errors[:manager], "can't be the employee themselves"
  end

  test "a manager can't be someone who reports to the employee" do
    head = create_employee
    lead = create_employee(manager: head)
    member = create_employee(manager: lead)

    head.manager = member
    refute head.valid?
    assert_includes head.errors[:manager], "reports to this employee, so it would create a loop"
  end

  test "deleting a manager leaves their reports unassigned, and deletes the manager's attendance" do
    head = create_employee
    member = create_employee(manager: head)
    head.attendance_months.create!(month: Date.new(2026, 11, 1), working_days: 21)

    head.destroy!
    assert_nil member.reload.manager_id
    assert_equal 0, AttendanceMonth.count
  end

  test "leave entitlement comes from the country; contractors get none" do
    assert_equal 24, build_employee(country_code: "IN").annual_leave_entitlement
    assert_equal 0, build_employee(country_code: "IN", employment_type: "contractor").annual_leave_entitlement
  end
end
