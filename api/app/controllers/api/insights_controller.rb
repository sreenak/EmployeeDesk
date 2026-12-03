module Api
  class InsightsController < ApplicationController
    # GET /api/insights/overview
    def overview
      render json: Insights::Overview.new.call
    end

    # GET /api/insights/countries/:code?job_title=
    def country
      render json: Insights::CountryInsights.new(params[:code], job_title: params[:job_title]).call
    end

    # GET /api/insights/roles?job_title=
    def role
      render json: Insights::RoleComparison.new(params.require(:job_title)).call
    end

    # GET /api/insights/pay_review?country=&direction=below|above&limit=
    def pay_review
      render json: Insights::PayReview.new(country: params[:country], direction: params[:direction],
                                           limit: params.fetch(:limit, 100)).call
    end
  end
end
