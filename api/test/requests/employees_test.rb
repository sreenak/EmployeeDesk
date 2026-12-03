require "test_helper"

class EmployeesApiTest < ActionDispatch::IntegrationTest
  def valid_params(**overrides)
    { employee: { full_name: "Maya Patel", email: "maya@employeedesk.test", job_title: "Product Manager",
                  department: "Product", country_code: "GB", salary: 82_000,
                  employment_type: "full_time", hired_on: "2021-09-01" }.merge(overrides) }
  end

  test "lists employees with pagination metadata" do
    3.times { create_employee }
    get "/api/employees", params: { per_page: 2 }

    assert_response :success
    assert_equal 2, json["data"].size
    assert_equal({ "page" => 1, "per_page" => 2, "total" => 3, "total_pages" => 2 }, json["meta"])
  end

  test "an out-of-range page returns the last page" do
    3.times { create_employee }
    get "/api/employees", params: { per_page: 2, page: 99 }
    assert_equal 2, json["meta"]["page"]
    assert_equal 1, json["data"].size
  end

  test "searches and filters" do
    create_employee(full_name: "Asha Rao", country_code: "IN", job_title: "Data Analyst")
    create_employee(full_name: "Asha Kumar", country_code: "GB", job_title: "Data Analyst", salary: 60_000)
    create_employee(full_name: "Liam Chen", country_code: "IN")

    get "/api/employees", params: { q: "asha" }
    assert_equal ["Asha Kumar", "Asha Rao"], json["data"].map { |e| e["full_name"] }

    get "/api/employees", params: { q: "asha", country: "in" }
    assert_equal ["Asha Rao"], json["data"].map { |e| e["full_name"] }

    get "/api/employees", params: { job_title: "Data Analyst", country: "GB" }
    assert_equal ["Asha Kumar"], json["data"].map { |e| e["full_name"] }
  end

  test "sorts by an allowed column and ignores unknown ones" do
    create_employee(full_name: "B", salary: 100)
    create_employee(full_name: "A", salary: 300)
    create_employee(full_name: "C", salary: 200)

    get "/api/employees", params: { sort: "salary", direction: "desc" }
    assert_equal [300, 200, 100], json["data"].map { |e| e["salary"] }

    get "/api/employees", params: { sort: "salary; DROP TABLE employees" }
    assert_equal %w[A B C], json["data"].map { |e| e["full_name"] }
  end

  test "shows one employee with currency, USD amount and pay position" do
    employee = create_employee(country_code: "GB", salary: 50_000)
    get "/api/employees/#{employee.id}"

    assert_response :success
    data = json["data"]
    assert_equal "GBP", data["currency"]
    assert_equal 63_500, data["salary_usd"]
    assert_equal employee.reload.employee_code, data["employee_code"]
    assert json.key?("pay_position")
  end

  test "creates an employee and returns its generated code" do
    assert_difference -> { Employee.count }, 1 do
      post "/api/employees", params: valid_params, as: :json
    end
    assert_response :created
    assert_match(/\AEMP-\d{6}\z/, json["data"]["employee_code"])
    assert_equal "United Kingdom", json["data"]["country_name"]
  end

  test "rejects invalid input with field-level errors" do
    post "/api/employees", params: valid_params(full_name: "", salary: -1), as: :json

    assert_response :unprocessable_entity
    assert_equal "validation_failed", json["error"]["code"]
    assert json["error"]["fields"].key?("full_name")
    assert json["error"]["fields"].key?("salary")
  end

  test "ignores attempts to set the employee code" do
    post "/api/employees", params: valid_params(employee_code: "EMP-HACKED"), as: :json
    assert_response :created
    refute_equal "EMP-HACKED", json["data"]["employee_code"]
  end

  test "updates an employee" do
    employee = create_employee(salary: 1_000_000)
    patch "/api/employees/#{employee.id}", params: { employee: { salary: 1_150_000, job_title: "Senior Software Engineer" } },
                                           as: :json
    assert_response :success
    assert_equal 1_150_000, employee.reload.salary
    assert_equal "Senior Software Engineer", employee.job_title
  end

  test "deletes an employee" do
    employee = create_employee
    delete "/api/employees/#{employee.id}"
    assert_response :no_content

    get "/api/employees/#{employee.id}"
    assert_response :not_found
    assert_equal "not_found", json["error"]["code"]
  end

  test "missing body is a bad request" do
    post "/api/employees", params: {}, as: :json
    assert_response :bad_request
  end

  test "meta lists countries with currency and headcount, titles and departments" do
    create_employee(country_code: "IN", job_title: "Data Analyst", department: "Data")
    get "/api/meta"

    india = json["countries"].find { |c| c["code"] == "IN" }
    assert_equal({ "code" => "IN", "name" => "India", "currency" => "INR", "usd_per_unit" => 0.012, "headcount" => 1 }, india)
    assert_equal [{ "name" => "Data Analyst", "headcount" => 1 }], json["job_titles"]
    assert_equal ["Data"], json["departments"]
    assert_equal %w[full_time contractor], json["employment_types"]
  end
end
