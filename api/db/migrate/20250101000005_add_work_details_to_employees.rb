# What HR needs beyond base salary to manage and pay someone: who they report
# to, where they work from, and the rest of their compensation.
class AddWorkDetailsToEmployees < ActiveRecord::Migration[8.0]
  def change
    # Deleting a manager leaves their reports unassigned rather than deleting them.
    add_reference :employees, :manager, foreign_key: { to_table: :employees, on_delete: :nullify }, index: true

    add_column :employees, :work_mode, :string, limit: 10, null: false, default: "hybrid"
    # Fixed annual allowances (housing, travel, meal...) in the same currency as salary.
    add_column :employees, :allowances, :bigint, null: false, default: 0
    # Target annual bonus as a percentage of base salary.
    add_column :employees, :bonus_target_percent, :integer, limit: 2, null: false, default: 0

    add_check_constraint :employees, "work_mode IN ('onsite', 'hybrid', 'remote')", name: "employees_work_mode_valid"
    add_check_constraint :employees, "allowances >= 0", name: "employees_allowances_non_negative"
    add_check_constraint :employees, "bonus_target_percent BETWEEN 0 AND 100", name: "employees_bonus_target_range"
    add_check_constraint :employees, "manager_id IS NULL OR manager_id <> id", name: "employees_not_own_manager"

    # Statutory/policy paid leave per year differs by country.
    add_column :countries, :annual_leave_days, :integer, limit: 2, null: false, default: 20
  end
end
