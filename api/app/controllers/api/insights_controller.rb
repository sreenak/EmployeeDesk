module Api
  class InsightsController < ApplicationController
    include CachedJson

    # GET /api/insights/overview
    def overview
      render_cached("overview") { Insights::Overview.new.call }
    end

    # GET /api/insights/countries/:code?job_title=
    def country
      code = params[:code].to_s.upcase
      Country.find(code) # 404 before touching the cache
      render_cached("country", code, params[:job_title].to_s) do
        Insights::CountryInsights.new(code, job_title: params[:job_title]).call
      end
    end

    # GET /api/insights/roles?job_title=
    def role
      title = params.require(:job_title)
      render_cached("role", title) { Insights::RoleComparison.new(title).call }
    end

    # GET /api/insights/pay_review?country=&direction=below|above&limit=
    def pay_review
      country = params[:country].to_s.upcase
      direction = params[:direction].to_s
      limit = params.fetch(:limit, 100).to_i
      render_cached("pay_review", country, direction, limit) do
        Insights::PayReview.new(country: country, direction: direction, limit: limit).call
      end
    end
  end
end
