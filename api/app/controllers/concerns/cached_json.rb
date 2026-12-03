# Two layers of caching for read endpoints, both keyed on the data version
# and on ResponseRevision (the code that shapes the JSON), so neither a data
# change nor a deploy can leave a client with an out-of-date response:
#   1. HTTP: an ETag; a browser that already has this version gets
#      304 Not Modified with no body, after a single primary-key lookup.
#   2. Server: the JSON payload is kept in Rails.cache, so other clients get
#      it without re-running the aggregate queries.
module CachedJson
  private

  def data_version
    @data_version ||= Employee.data_version
  end

  # What an ETag must change with: the data and the response code.
  def response_version
    [ResponseRevision::VALUE, data_version]
  end

  def render_cached(name, *parts)
    return unless stale?(etag: [name, parts, response_version])

    render json: Insights::Cache.fetch(name, *parts, version: response_version) { yield }
  end
end
