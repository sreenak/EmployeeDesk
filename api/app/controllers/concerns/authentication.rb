# Every API request must carry "Authorization: Bearer <token>" from
# POST /api/session. Controllers that allow signed-out access (only sign-in)
# skip the before_action.
module Authentication
  extend ActiveSupport::Concern

  BEARER = /\ABearer\s+(\S+)\z/

  included do
    before_action :authenticate_hr_user!
  end

  private

  attr_reader :current_session

  def current_hr_user = current_session&.hr_user

  def authenticate_hr_user!
    token = request.authorization.to_s[BEARER, 1]
    @current_session = HrSession.find_live(token)
    return if @current_session

    response.headers["WWW-Authenticate"] = %(Bearer realm="EmployeeDesk")
    render_error :unauthorized, "unauthorized", "Please sign in to continue"
  end
end
