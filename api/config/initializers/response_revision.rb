require "digest"

# Fingerprint of the code that shapes API responses. It is part of every ETag
# and cache key, so after a deploy that changes a response, browsers and
# caches can't keep serving the old shape for unchanged data (they did: a
# new overview field was missing because the browser got 304 for its old
# copy). Computed once at boot from the files themselves, so every server
# running the same code agrees on it. APP_REVISION (e.g. a git SHA) wins if set.
module ResponseRevision
  SOURCES = %w[app/controllers app/serializers app/queries app/services/payroll app/models].freeze

  def self.compute(root = Rails.root)
    files = SOURCES.flat_map { |dir| Dir[File.join(root, dir, "**/*.rb")] }.sort
    Digest::SHA256.hexdigest(files.map { |f| "#{f.delete_prefix(root.to_s)}:#{File.read(f)}" }.join("\n"))[0, 12]
  end

  VALUE = ENV.fetch("APP_REVISION") { compute }.freeze
end
