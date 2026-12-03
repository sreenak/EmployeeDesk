require "test_helper"

# Caching must make repeat reads cheap without ever serving stale numbers.
class CachingTest < ActionDispatch::IntegrationTest
  setup do
    @original_cache = Rails.cache
    Rails.cache = ActiveSupport::Cache::MemoryStore.new
    create_salaries([60_000, 70_000, 80_000], country_code: "DE", job_title: "Software Engineer")
  end

  teardown { Rails.cache = @original_cache }

  test "a client with the current ETag gets 304 Not Modified" do
    get "/api/insights/countries/DE"
    assert_response :success
    etag = response.headers["ETag"]
    assert etag

    get "/api/insights/countries/DE", headers: { "If-None-Match" => etag }
    assert_response :not_modified
    assert_empty response.body
  end

  test "any change to an employee invalidates cached insights" do
    get "/api/insights/countries/DE"
    assert_equal 70_000, json["summary"]["median"]
    etag = response.headers["ETag"]

    create_employee(country_code: "DE", job_title: "Software Engineer", salary: 200_000)

    get "/api/insights/countries/DE", headers: { "If-None-Match" => etag }
    assert_response :success
    assert_equal 75_000, json["summary"]["median"]
  end

  test "updates and deletes invalidate too" do
    get "/api/insights/overview"
    assert_equal 3, json["headcount"]

    Employee.order(:salary).first.update!(salary: 65_000)
    get "/api/insights/countries/DE"
    assert_equal 65_000, json["summary"]["min"]

    Employee.order(:salary).first.destroy!
    get "/api/insights/overview"
    assert_equal 2, json["headcount"]
  end

  test "the employee list also answers 304 when nothing changed" do
    get "/api/employees", params: { country: "DE" }
    etag = response.headers["ETag"]

    get "/api/employees", params: { country: "DE" }, headers: { "If-None-Match" => etag }
    assert_response :not_modified
  end

  test "JSON is gzip-compressed when the client accepts it" do
    get "/api/employees", headers: { "Accept-Encoding" => "gzip" }
    assert_equal "gzip", response.headers["Content-Encoding"]
  end

  test "a deploy that changes response code invalidates old ETags even when the data is unchanged" do
    get "/api/insights/overview"
    old_etag = response.headers["ETag"]

    with_revision("next-release") do
      get "/api/insights/overview", headers: { "If-None-Match" => old_etag }
      assert_response :success # not 304: the browser must get the new shape
      refute_equal old_etag, response.headers["ETag"]
    end
  end

  test "the response revision is a stable fingerprint of the code" do
    assert_equal ResponseRevision.compute, ResponseRevision.compute
    assert_match(/\A\h{12}\z/, ResponseRevision.compute)
  end

  private

  def with_revision(value)
    original = ResponseRevision::VALUE
    ResponseRevision.send(:remove_const, :VALUE)
    ResponseRevision.const_set(:VALUE, value)
    yield
  ensure
    ResponseRevision.send(:remove_const, :VALUE)
    ResponseRevision.const_set(:VALUE, original)
  end
end
