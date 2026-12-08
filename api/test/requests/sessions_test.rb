require "test_helper"

class SessionsApiTest < ActionDispatch::IntegrationTest
  setup { @user = create_hr_user(email: "ops@employeedesk.test") }

  def sign_in(email: "ops@employeedesk.test", password: "correct-horse-1")
    post "/api/session", params: { email: email, password: password }, as: :json, signed_in: false
  end

  test "signs in with the right password and returns a token and the user" do
    sign_in(email: "OPS@employeedesk.test")

    assert_response :created
    assert json["token"].present?
    assert_equal "ops@employeedesk.test", json["user"]["email"]
    assert_not_includes json["user"].keys, "password_digest"
  end

  test "stores only a digest of the token" do
    sign_in
    assert_nil HrSession.find_by(token_digest: json["token"])
    assert HrSession.find_live(json["token"])
  end

  test "a wrong password or unknown email gets the same 401" do
    sign_in(password: "wrong-password")
    assert_response :unauthorized
    assert_equal "invalid_credentials", json["error"]["code"]

    sign_in(email: "nobody@employeedesk.test")
    assert_response :unauthorized
    assert_equal "invalid_credentials", json["error"]["code"]

    post "/api/session", params: {}, as: :json, signed_in: false
    assert_response :unauthorized
  end

  test "the token reads the current user and stops working after sign-out" do
    sign_in
    headers = { "Authorization" => "Bearer #{json['token']}" }

    get "/api/session", headers: headers, signed_in: false
    assert_response :success
    assert_equal "ops@employeedesk.test", json["user"]["email"]

    delete "/api/session", headers: headers, signed_in: false
    assert_response :no_content

    get "/api/employees", headers: headers, signed_in: false
    assert_response :unauthorized
  end

  test "an expired token is rejected" do
    session, token = HrSession.issue!(@user)
    session.update!(expires_at: 1.minute.ago)

    get "/api/session", headers: { "Authorization" => "Bearer #{token}" }, signed_in: false
    assert_response :unauthorized
  end

  test "every API route needs a token" do
    get "/api/employees", signed_in: false
    assert_response :unauthorized
    assert_equal "unauthorized", json["error"]["code"]
    assert_match "Bearer", response.headers["WWW-Authenticate"]

    get "/api/insights/overview", headers: { "Authorization" => "Bearer not-a-real-token" }, signed_in: false
    assert_response :unauthorized

    get "/api/meta", headers: { "Authorization" => "Basic abc" }, signed_in: false
    assert_response :unauthorized
  end

  test "the health check stays open" do
    get "/up", signed_in: false
    assert_response :success
  end
end
