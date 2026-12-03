# Every insight groups by country and/or job title and then sorts salaries
# (PERCENTILE_CONT). Including salary in the index lets Postgres answer those
# queries with index-only scans instead of visiting the table. These replace
# the two-column indexes, which become redundant prefixes.
class AddCoveringSalaryIndexes < ActiveRecord::Migration[8.0]
  def change
    remove_index :employees, %i[country_code job_title]
    remove_index :employees, %i[job_title country_code]
    add_index :employees, %i[country_code job_title salary], name: "index_employees_on_country_title_salary"
    add_index :employees, %i[job_title country_code salary], name: "index_employees_on_title_country_salary"
  end
end
