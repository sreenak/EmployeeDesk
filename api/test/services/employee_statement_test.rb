require "test_helper"

class EmployeeStatementTest < ActiveSupport::TestCase
  def add_month(employee, month, paid: 0, sick: 0, unpaid: 0)
    employee.attendance_months.create!(month: month, working_days: AttendanceMonth.working_days_in(month),
                                       paid_leave_days: paid, sick_leave_days: sick, unpaid_leave_days: unpaid)
  end

  test "summarises pay, attendance and this year's leave" do
    asha = create_employee(country_code: "IN", salary: 1_200_000, allowances: 360_000, bonus_target_percent: 10)
    add_month(asha, Date.new(2025, 12, 1), paid: 5)              # last year: not in this year's balance
    add_month(asha, Date.new(2026, 10, 1), paid: 2, sick: 1)     # 22 working days
    add_month(asha, Date.new(2026, 11, 1), paid: 1, unpaid: 2)   # 21 working days

    result = Payroll::EmployeeStatement.new(asha).call

    assert_equal 1_680_000, result[:compensation][:total_target]
    assert_equal %w[2025-12-01 2026-10-01 2026-11-01], result[:attendance][:months].pluck(:month)

    summary = result[:attendance][:summary]
    assert_equal 23 + 22 + 21, summary[:working_days]
    assert_equal 66 - 11, summary[:present_days]
    assert_equal 83.3, summary[:attendance_rate]
    assert_equal 2, summary[:unpaid_leave_days]
    assert_equal (100_000.0 / 21 * 2).round, summary[:loss_of_pay]

    assert_equal({ year: 2026, entitlement: 24, taken: 3, balance: 21, sick_days: 1, unpaid_days: 2 }, result[:leave])
  end

  test "contractors have no leave entitlement" do
    contractor = create_employee(employment_type: "contractor")
    assert_equal 0, Payroll::EmployeeStatement.new(contractor).call[:leave][:entitlement]
  end

  test "someone with no attendance yet gets empty, not broken, numbers" do
    result = Payroll::EmployeeStatement.new(create_employee).call
    assert_empty result[:attendance][:months]
    assert_nil result[:attendance][:summary][:attendance_rate]
  end
end
