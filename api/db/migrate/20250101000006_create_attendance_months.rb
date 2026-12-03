# One row per employee per month: the inputs payroll needs. Present days are
# derived (working days minus leave), so the row can't contradict itself.
class CreateAttendanceMonths < ActiveRecord::Migration[8.0]
  def change
    create_table :attendance_months do |t|
      t.references :employee, null: false, index: false, foreign_key: { on_delete: :cascade }
      t.date :month, null: false # first day of the month
      t.integer :working_days, limit: 2, null: false
      t.integer :paid_leave_days, limit: 2, null: false, default: 0
      t.integer :sick_leave_days, limit: 2, null: false, default: 0
      t.integer :unpaid_leave_days, limit: 2, null: false, default: 0
    end

    add_index :attendance_months, %i[employee_id month], unique: true
    add_index :attendance_months, :month # org-wide monthly trends
    add_check_constraint :attendance_months, "EXTRACT(DAY FROM month) = 1", name: "attendance_month_is_first_day"
    add_check_constraint :attendance_months,
                         "working_days BETWEEN 1 AND 31 AND paid_leave_days >= 0 AND sick_leave_days >= 0 " \
                         "AND unpaid_leave_days >= 0 " \
                         "AND paid_leave_days + sick_leave_days + unpaid_leave_days <= working_days",
                         name: "attendance_days_consistent"
  end
end
