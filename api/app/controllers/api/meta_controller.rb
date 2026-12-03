module Api
  # Reference data the UI needs for forms and filters.
  class MetaController < ApplicationController
    def show
      headcount = Employee.group(:country_code).count
      render json: {
        countries: Country.ordered.map do |c|
          { code: c.code, name: c.name, currency: c.currency, usd_per_unit: c.usd_per_unit.to_f,
            headcount: headcount.fetch(c.code, 0) }
        end,
        job_titles: Employee.group(:job_title).order(:job_title).count
                            .map { |title, count| { name: title, headcount: count } },
        departments: Employee.distinct.order(:department).pluck(:department),
        employment_types: Employee::EMPLOYMENT_TYPES
      }
    end
  end
end
