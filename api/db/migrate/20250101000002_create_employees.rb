class CreateEmployees < ActiveRecord::Migration[8.0]
  def up
    enable_extension "pg_trgm" # fast "contains" search on name / email

    create_table :employees do |t|
      t.string  :full_name, null: false, limit: 120
      t.string  :email, null: false, limit: 254
      t.string  :job_title, null: false, limit: 80
      t.string  :department, null: false, limit: 60
      t.string  :country_code, limit: 2, null: false
      t.bigint  :salary, null: false # annual gross, whole units of the country's currency
      t.string  :employment_type, null: false, default: "full_time", limit: 20
      t.date    :hired_on, null: false
      t.timestamps default: -> { "CURRENT_TIMESTAMP" }
    end

    # Human-friendly employee code (EMP-000123) derived by the database from
    # the id, so bulk COPY seeding and the API get it the same way and it can
    # never drift from the record.
    execute <<~SQL
      ALTER TABLE employees
        ADD COLUMN employee_code varchar(12)
        GENERATED ALWAYS AS ('EMP-' || lpad(id::text, 6, '0')) STORED
    SQL

    add_foreign_key :employees, :countries, column: :country_code, primary_key: :code
    add_check_constraint :employees, "salary > 0", name: "employees_salary_positive"
    add_check_constraint :employees, "employment_type IN ('full_time', 'contractor')",
                         name: "employees_employment_type_valid"

    add_index :employees, :employee_code, unique: true
    add_index :employees, "lower(email)", unique: true, name: "index_employees_on_lower_email"
    # Every insight filters by country and/or job title
    add_index :employees, %i[country_code job_title]
    add_index :employees, %i[job_title country_code]
    add_index :employees, :department
    add_index :employees, :full_name, using: :gin, opclass: :gin_trgm_ops,
                                      name: "index_employees_on_full_name_trgm"
    add_index :employees, :email, using: :gin, opclass: :gin_trgm_ops,
                                  name: "index_employees_on_email_trgm"
  end

  def down
    drop_table :employees
  end
end
