require "test_helper"

class HrUserTest < ActiveSupport::TestCase
  def build(**attrs)
    HrUser.new({ name: "Hana Ito", email: "hana@employeedesk.test", password: "correct-horse-1" }.merge(attrs))
  end

  test "stores the email lower-case and trimmed" do
    assert_equal "hana@employeedesk.test", build(email: "  Hana@EmployeeDesk.TEST ").email
  end

  test "rejects short passwords, bad emails and duplicates" do
    assert_includes build(password: "short").tap(&:validate).errors[:password].join, "too short"
    assert build(email: "not-an-email").invalid?
    build.save!
    assert build(email: "HANA@employeedesk.test").invalid?
  end

  test "authenticates case-insensitively by email" do
    build.save!
    assert HrUser.authenticate_by(email: "HANA@employeedesk.test", password: "correct-horse-1")
    assert_nil HrUser.authenticate_by(email: "hana@employeedesk.test", password: "wrong-password")
  end

  test "the demo account is created once and never reset" do
    user = HrUser.ensure_demo!(password: "first-password")
    assert_no_difference("HrUser.count") { HrUser.ensure_demo!(password: "second-password") }
    assert user.reload.authenticate("first-password")
  end
end
