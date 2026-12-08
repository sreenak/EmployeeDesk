ENV["RAILS_ENV"] ||= "test"
require_relative "../config/environment"
require "rails/test_help"

module EmployeeFactory
  DEFAULTS = {
    full_name: "Asha Rao", job_title: "Software Engineer", department: "Engineering",
    country_code: "IN", salary: 1_800_000, employment_type: "full_time", hired_on: Date.new(2022, 4, 1)
  }.freeze

  # Unique email per call so tests never collide on the unique index.
  def build_employee(**attrs)
    @employee_seq = (@employee_seq || 0) + 1
    Employee.new(DEFAULTS.merge(email: "person#{@employee_seq}@employeedesk.test").merge(attrs))
  end

  def create_employee(**attrs)
    build_employee(**attrs).tap(&:save!)
  end

  # Several employees with the given salaries for one country/title.
  def create_salaries(salaries, **attrs)
    salaries.map { |s| create_employee(salary: s, **attrs) }
  end
end

module ActiveSupport
  class TestCase
    fixtures :countries
    include EmployeeFactory
  end
end

# Every API route needs a signed-in HR user, so integration requests send a
# bearer token unless they pass `signed_in: false`.
module SignedInRequests
  def create_hr_user(**attrs)
    HrUser.create!({ name: "Hana Ito", email: "hana@employeedesk.test", password: "correct-horse-1" }.merge(attrs))
  end

  def auth_headers
    @auth_headers ||= { "Authorization" => "Bearer #{HrSession.issue!(create_hr_user).last}" }
  end

  %i[get post patch put delete head].each do |verb|
    define_method(verb) do |path, signed_in: true, **options|
      options[:headers] = auth_headers.merge(options[:headers] || {}) if signed_in
      super(path, **options)
    end
  end
end

class ActionDispatch::IntegrationTest
  fixtures :countries
  include EmployeeFactory
  include SignedInRequests

  def json = response.parsed_body
end
