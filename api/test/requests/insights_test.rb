require "test_helper"

class InsightsApiTest < ActionDispatch::IntegrationTest
  setup do
    create_salaries([60_000, 70_000, 80_000, 90_000, 100_000], country_code: "DE", job_title: "Software Engineer")
  end

  test "overview" do
    get "/api/insights/overview"
    assert_response :success
    assert_equal 5, json["headcount"]
    assert_equal "DE", json["countries"].first["code"]
  end

  test "country insights with a job title" do
    get "/api/insights/countries/de", params: { job_title: "Software Engineer" }
    assert_response :success
    assert_equal "EUR", json["country"]["currency"]
    assert_equal 80_000, json["job_title"]["average"]
  end

  test "unknown country is a 404 with the standard error shape" do
    get "/api/insights/countries/XX"
    assert_response :not_found
    assert_equal "not_found", json["error"]["code"]
  end

  test "role comparison requires a job title" do
    get "/api/insights/roles"
    assert_response :bad_request

    get "/api/insights/roles", params: { job_title: "Software Engineer" }
    assert_equal ["DE"], json["countries"].map { |c| c["code"] }
  end

  test "pay review" do
    get "/api/insights/pay_review", params: { direction: "above" }
    assert_response :success
    assert_equal [100_000], json["employees"].map { |e| e["salary"] }
    assert_equal({ "below" => 1, "above" => 1 }, json["counts"])
  end
end
