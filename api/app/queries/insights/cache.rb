module Insights
  # Caches insight results under the current data version (DataVersion,
  # bumped in the same transaction as every employee write and by the seed
  # loader). A cached result can therefore never be stale — no manual expiry
  # needed. The time limit only bounds memory use.
  module Cache
    module_function

    def fetch(name, *parts, version: [ResponseRevision::VALUE, Employee.data_version], &block)
      Rails.cache.fetch(["insights", name, *parts, version], expires_in: 12.hours, &block)
    end
  end
end
