# JSON shape of an employee. Kept explicit so the API contract is visible in
# one place and internal columns never leak by accident.
class EmployeeSerializer
  def self.many(employees) = employees.map { |e| new(e).as_json }

  # Just enough to name and link a person (manager, direct report).
  def self.brief(employee)
    return nil if employee.nil?

    { id: employee.id, employee_code: employee.employee_code, full_name: employee.full_name,
      job_title: employee.job_title }
  end

  def initialize(employee)
    @employee = employee
  end

  def as_json(*)
    e = @employee
    {
      id: e.id,
      employee_code: e.employee_code,
      full_name: e.full_name,
      email: e.email,
      job_title: e.job_title,
      department: e.department,
      country_code: e.country_code,
      country_name: e.country&.name,
      currency: e.currency,
      salary: e.salary,
      salary_usd: e.salary_usd,
      employment_type: e.employment_type,
      work_mode: e.work_mode,
      allowances: e.allowances,
      bonus_target_percent: e.bonus_target_percent,
      manager_id: e.manager_id,
      hired_on: e.hired_on&.iso8601,
      created_at: e.created_at&.iso8601,
      updated_at: e.updated_at&.iso8601
    }
  end
end
