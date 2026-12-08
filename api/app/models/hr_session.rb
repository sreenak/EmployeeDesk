# A signed-in browser. The bearer token itself is returned once, at sign-in;
# only its digest is kept, and it stops working after TTL or on sign-out.
class HrSession < ApplicationRecord
  TTL = 12.hours

  belongs_to :hr_user

  scope :live, -> { where(expires_at: Time.current..) }

  # Returns [session, token]. Also clears this user's expired sessions so the
  # table does not grow without bound.
  def self.issue!(hr_user)
    token = SecureRandom.urlsafe_base64(32)
    transaction do
      hr_user.hr_sessions.where(expires_at: ...Time.current).delete_all
      [create!(hr_user: hr_user, token_digest: digest(token), expires_at: TTL.from_now), token]
    end
  end

  def self.find_live(token)
    return if token.blank?

    live.includes(:hr_user).find_by(token_digest: digest(token))
  end

  def self.digest(token) = OpenSSL::Digest::SHA256.hexdigest(token)
end
