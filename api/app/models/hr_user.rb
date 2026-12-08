# An HR staff member who can sign in. Emails are stored lower-case, so the
# unique index and sign-in are both case-insensitive.
class HrUser < ApplicationRecord
  MIN_PASSWORD_LENGTH = 10

  has_secure_password
  has_many :hr_sessions, dependent: :delete_all

  normalizes :email, with: ->(email) { email.strip.downcase }

  validates :name, :title, :team, presence: true
  validates :email, presence: true, uniqueness: true, format: { with: URI::MailTo::EMAIL_REGEXP }
  validates :password, length: { minimum: MIN_PASSWORD_LENGTH }, allow_nil: true

  # The account the demo and Docker setup sign in with. Created once; an
  # existing account (and any password changed since) is left alone.
  DEMO = { name: "Ananya Rao", title: "HR Manager", team: "People Operations",
           email: "ananya.rao@employeedesk.example" }.freeze

  def self.ensure_demo!(password: ENV.fetch("HR_DEMO_PASSWORD", "employeedesk-demo"))
    find_or_create_by!(email: DEMO[:email]) do |user|
      user.assign_attributes(DEMO.except(:email))
      user.password = password
    end
  end

  def as_profile
    { id: id, name: name, title: title, team: team, email: email }
  end
end
