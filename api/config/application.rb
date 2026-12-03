require_relative "boot"

require "rails"
require "active_model/railtie"
require "active_record/railtie"
require "action_controller/railtie"

Bundler.require(*Rails.groups)

module EmployeeDeskApi
  class Application < Rails::Application
    config.load_defaults 8.0

    # JSON API only; the UI is the Next.js app in ../web
    config.api_only = true

    # gzip JSON responses (employee pages compress ~6-8x)
    config.middleware.use Rack::Deflater

    config.time_zone = "UTC"
    config.active_record.default_timezone = :utc
  end
end
