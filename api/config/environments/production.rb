Rails.application.configure do
  config.enable_reloading = false
  config.eager_load = true
  config.consider_all_requests_local = false
  config.force_ssl = ENV["FORCE_SSL"] == "true"
  config.logger = ActiveSupport::TaggedLogging.new(ActiveSupport::Logger.new($stdout))
  config.log_level = ENV.fetch("RAILS_LOG_LEVEL", "info")
  config.active_support.report_deprecations = false
  config.active_record.dump_schema_after_migration = false
  # Per-process cache for insight payloads (see Insights::Cache). With several
  # app servers, switch to a shared store (Solid Cache / Redis).
  config.cache_store = :memory_store, { size: 64 * 1024 * 1024 }
end
