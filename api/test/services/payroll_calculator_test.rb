require "test_helper"

class PayrollCalculatorTest < ActiveSupport::TestCase
  Attendance = Struct.new(:month, :working_days, :paid_leave_days, :sick_leave_days, :unpaid_leave_days,
                          keyword_init: true)

  def calculator = Payroll::Calculator.new(salary: 1_200_000, allowances: 360_000, bonus_target_percent: 10)

  test "annual target pay adds allowances and the target bonus to base" do
    assert_equal({ base: 1_200_000, allowances: 360_000, bonus_target: 120_000, total_target: 1_680_000,
                   monthly_fixed: 130_000 }, calculator.annual)
  end

  test "unpaid leave costs one day of monthly base per day" do
    # 1,200,000 / 12 = 100,000 a month; over 20 working days = 5,000 a day
    assert_equal 10_000, calculator.loss_of_pay(working_days: 20, unpaid_leave_days: 2)
    assert_equal 0, calculator.loss_of_pay(working_days: 20, unpaid_leave_days: 0)
  end

  test "a month's statement: paid and sick leave are free, unpaid leave reduces pay" do
    month = calculator.month(Attendance.new(month: Date.new(2026, 11, 1), working_days: 20, paid_leave_days: 2,
                                            sick_leave_days: 1, unpaid_leave_days: 1))
    assert_equal 16, month.present_days
    assert_equal 130_000, month.gross
    assert_equal 5_000, month.loss_of_pay
    assert_equal 125_000, month.payable
  end

  test "allowances are not reduced by unpaid leave" do
    no_allowance = Payroll::Calculator.new(salary: 1_200_000, allowances: 0, bonus_target_percent: 0)
    assert_equal calculator.loss_of_pay(working_days: 21, unpaid_leave_days: 3),
                 no_allowance.loss_of_pay(working_days: 21, unpaid_leave_days: 3)
  end

  test "working days are Monday to Friday" do
    assert_equal 23, AttendanceMonth.working_days_in(Date.new(2026, 12, 1)) # starts on a Tuesday
    assert_equal 20, AttendanceMonth.working_days_in(Date.new(2026, 2, 1))
  end
end
