module Payroll
  # Turns an employee's compensation and monthly attendance into the numbers
  # HR checks before payroll runs. Pure Ruby, no database: easy to test.
  #
  # Rules (documented in docs/plan.md):
  # * Annual target pay = base salary + allowances + target bonus.
  # * Monthly fixed pay = (base + allowances) / 12. The bonus is paid separately.
  # * Unpaid leave reduces base pay only: base / 12 / working days in the month,
  #   per unpaid day ("loss of pay"). Paid and sick leave cost nothing.
  # * Amounts are gross, before tax and statutory deductions, which differ by
  #   country and are out of scope.
  class Calculator
    Month = Struct.new(:month, :working_days, :present_days, :paid_leave_days, :sick_leave_days,
                       :unpaid_leave_days, :gross, :loss_of_pay, :payable, keyword_init: true)

    def initialize(salary:, allowances:, bonus_target_percent:)
      @salary = Integer(salary)
      @allowances = Integer(allowances)
      @bonus_percent = Integer(bonus_target_percent)
    end

    def annual
      bonus = (@salary * @bonus_percent / 100.0).round
      {
        base: @salary,
        allowances: @allowances,
        bonus_target: bonus,
        total_target: @salary + @allowances + bonus,
        monthly_fixed: monthly_gross
      }
    end

    def monthly_gross = ((@salary + @allowances) / 12.0).round

    def loss_of_pay(working_days:, unpaid_leave_days:)
      return 0 if unpaid_leave_days.to_i.zero?

      (@salary / 12.0 / working_days * unpaid_leave_days).round
    end

    # attendance: anything responding to month, working_days, paid_leave_days,
    # sick_leave_days, unpaid_leave_days (AttendanceMonth rows).
    def month(attendance)
      lop = loss_of_pay(working_days: attendance.working_days, unpaid_leave_days: attendance.unpaid_leave_days)
      leave = attendance.paid_leave_days + attendance.sick_leave_days + attendance.unpaid_leave_days
      Month.new(
        month: attendance.month, working_days: attendance.working_days,
        present_days: attendance.working_days - leave,
        paid_leave_days: attendance.paid_leave_days, sick_leave_days: attendance.sick_leave_days,
        unpaid_leave_days: attendance.unpaid_leave_days,
        gross: monthly_gross, loss_of_pay: lop, payable: monthly_gross - lop
      )
    end
  end
end
