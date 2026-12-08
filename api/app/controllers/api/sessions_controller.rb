module Api
  # Sign in (create), who am I (show), sign out (destroy).
  class SessionsController < ApplicationController
    skip_before_action :authenticate_hr_user!, only: :create

    # Slows password guessing; counted per IP in Rails.cache.
    rate_limit to: 10, within: 3.minutes, only: :create, with: -> {
      render_error :too_many_requests, "rate_limited", "Too many sign-in attempts. Try again in a few minutes."
    }

    def create
      user = HrUser.authenticate_by(email: params[:email].to_s, password: params[:password].to_s)
      return render_error(:unauthorized, "invalid_credentials", "Email or password is incorrect") unless user

      session, token = HrSession.issue!(user)
      render json: { token: token, expires_at: session.expires_at, user: user.as_profile }, status: :created
    end

    def show
      render json: { expires_at: current_session.expires_at, user: current_hr_user.as_profile }
    end

    def destroy
      current_session.destroy!
      head :no_content
    end
  end
end
