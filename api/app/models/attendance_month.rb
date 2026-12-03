# Attendance and leave for one employee in one month.
class AttendanceMonth < ApplicationRecord
  belongs_to :employee

  def leave_days = paid_leave_days + sick_leave_days + unpaid_leave_days

  def present_days = working_days - leave_days

  # Mon–Fri in the month. Public holidays vary by country and are ignored here
  # (see docs/trade-offs.md).
  def self.working_days_in(month)
    first = month.beginning_of_month
    (first..first.end_of_month).count { |d| !d.saturday? && !d.sunday? }
  end
end
