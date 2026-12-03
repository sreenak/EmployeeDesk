require "test_helper"

# Three people in Germany (1 EUR = 1.08 USD): a manager and two reports.
class OverviewWorkforceTest < ActiveSupport::TestCase
  test "overview: target compensation, workforce shape and attendance trend" do
    # DE: 1 EUR = 1.08 USD
    head = create_employee(country_code: "DE", salary: 100_000, allowances: 10_000, bonus_target_percent: 10,
                           work_mode: "onsite")
    member = create_employee(country_code: "DE", salary: 60_000, manager: head, work_mode: "remote")
    create_employee(country_code: "DE", salary: 40_000, manager: head, employment_type: "contractor")
    # November 2026 has 21 working days
    november = Date.new(2026, 11, 1)
    head.attendance_months.create!(month: november, working_days: 21, paid_leave_days: 1)
    member.attendance_months.create!(month: november, working_days: 21, unpaid_leave_days: 3)

    result = Insights::Overview.new.call

    assert_equal({ base_usd: 216_000, allowances_usd: 10_800, bonus_target_usd: 10_800, total_target_usd: 237_600 },
                 result[:compensation])

    workforce = result[:workforce]
    assert_equal [1, 1, 1], workforce[:work_modes].pluck(:headcount) # onsite, hybrid, remote
    assert_equal 1, workforce[:managers]
    assert_equal 2.0, workforce[:average_team_size]

    assert_equal 1, result[:attendance].size
    month = result[:attendance].first
    assert_equal "2026-11-01", month[:month]
    assert_equal 42, month[:working_days]
    assert_equal 38, month[:present_days]
    assert_equal 90.5, month[:attendance_rate]
    assert_equal 1, month[:people_with_unpaid_leave]
    # 60,000 / 12 / 21 x 3 days = 714.29 EUR x 1.08 = 771 USD
    assert_equal 771, month[:loss_of_pay_usd]
  end
end
