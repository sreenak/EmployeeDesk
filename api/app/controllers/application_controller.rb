class ApplicationController < ActionController::API
  include Authentication

  rescue_from ActiveRecord::RecordNotFound do |e|
    render_error :not_found, "not_found", "#{e.model || 'Record'} not found"
  end

  rescue_from ActionController::ParameterMissing do |e|
    render_error :bad_request, "bad_request", e.message
  end

  rescue_from ActiveRecord::RecordInvalid do |e|
    render_validation_errors(e.record)
  end

  private

  # One error shape for the whole API: { error: { code, message, fields? } }
  def render_error(status, code, message, fields: nil)
    body = { code: code, message: message }
    body[:fields] = fields if fields
    render json: { error: body }, status: status
  end

  def render_validation_errors(record)
    render_error :unprocessable_entity, "validation_failed", "Please correct the highlighted fields",
                 fields: record.errors.to_hash(true)
  end
end
