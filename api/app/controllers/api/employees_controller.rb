module Api
  class EmployeesController < ApplicationController
    include Paginates
    include CachedJson

    PERMITTED = %i[full_name email job_title department country_code salary employment_type hired_on
                   work_mode allowances bonus_target_percent manager_id].freeze
    REPORTS_SHOWN = 8

    # GET /api/employees?q=&country=&job_title=&department=&employment_type=&work_mode=&manager_id=
    #                   &sort=&direction=&page=&per_page=
    def index
      return unless stale?(etag: ["employees", request.query_parameters.sort, response_version])

      records, meta = paginate(filtered_scope)
      render json: { data: EmployeeSerializer.many(records), meta: meta }
    end

    # GET /api/employees/:id — the profile: reporting line, where the person
    # sits in their pay band, and their pay, leave and attendance statement.
    def show
      employee = Employee.includes(:country, :manager).find(params[:id])
      # pay position depends on the whole peer group, so key on the data version
      return unless stale?(etag: ["employee", employee.id, response_version])

      reports = employee.direct_reports
      render json: {
        data: EmployeeSerializer.new(employee).as_json,
        manager: EmployeeSerializer.brief(employee.manager),
        direct_reports: {
          total: reports.count,
          people: reports.order(:full_name).limit(REPORTS_SHOWN).map { |r| EmployeeSerializer.brief(r) }
        },
        pay_position: Insights::PayPosition.new(employee).call,
        **Payroll::EmployeeStatement.new(employee).call
      }
    end

    def create
      employee = Employee.new(employee_params)
      if employee.save
        # reload picks up the database-generated employee_code
        render json: { data: EmployeeSerializer.new(employee.reload).as_json }, status: :created
      else
        render_validation_errors(employee)
      end
    end

    def update
      employee = Employee.find(params[:id])
      if employee.update(employee_params)
        render json: { data: EmployeeSerializer.new(employee).as_json }
      else
        render_validation_errors(employee)
      end
    end

    def destroy
      Employee.find(params[:id]).destroy!
      head :no_content
    end

    private

    def employee_params
      params.require(:employee).permit(*PERMITTED)
    end

    def filtered_scope
      scope = Employee.includes(:country).search(params[:q])
      scope = scope.where(country_code: params[:country].to_s.upcase) if params[:country].present?
      scope = scope.where(job_title: params[:job_title]) if params[:job_title].present?
      scope = scope.where(department: params[:department]) if params[:department].present?
      scope = scope.where(employment_type: params[:employment_type]) if params[:employment_type].present?
      scope = scope.where(work_mode: params[:work_mode]) if params[:work_mode].present?
      scope = scope.where(manager_id: params[:manager_id]) if params[:manager_id].present?
      scope.order(sort_order)
    end

    def sort_order
      column = Employee::SORTABLE_COLUMNS.include?(params[:sort]) ? params[:sort] : "full_name"
      direction = params[:direction] == "desc" ? :desc : :asc
      { column => direction, id: :asc } # id breaks ties so pages never overlap
    end
  end
end
