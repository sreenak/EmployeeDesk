module Payroll
  # Everything the profile page shows about pay, leave and attendance for one
  # employee, built from at most two small indexed queries.
  class EmployeeStatement
    MONTHS = 12

    def initialize(employee)
      @employee = employee
      @calculator = Calculator.new(salary: employee.salary, allowances: employee.allowances,
                                   bonus_target_percent: employee.bonus_target_percent)
    end

    def call
      months = recent_months.map { |row| @calculator.month(row) }
      {
        compensation: @calculator.annual,
        attendance: {
          months: months.map { |m| m.to_h.merge(month: m.month.iso8601) },
          summary: summary(months)
        },
        leave: leave(months)
      }
    end

    private

    def recent_months
      @employee.attendance_months.order(month: :desc).limit(MONTHS).to_a.reverse
    end

    def summary(months)
      working = months.sum(&:working_days)
      present = months.sum(&:present_days)
      {
        months: months.size,
        working_days: working,
        present_days: present,
        attendance_rate: working.zero? ? nil : (100.0 * present / working).round(1),
        unpaid_leave_days: months.sum(&:unpaid_leave_days),
        loss_of_pay: months.sum(&:loss_of_pay)
      }
    end

    # Leave year = calendar year of the latest attendance month.
    def leave(months)
      year = months.last&.month&.year || Date.current.year
      this_year = months.select { |m| m.month.year == year }
      taken = this_year.sum(&:paid_leave_days)
      entitlement = @employee.annual_leave_entitlement
      {
        year: year,
        entitlement: entitlement,
        taken: taken,
        balance: [entitlement - taken, 0].max,
        sick_days: this_year.sum(&:sick_leave_days),
        unpaid_days: this_year.sum(&:unpaid_leave_days)
      }
    end
  end
end
