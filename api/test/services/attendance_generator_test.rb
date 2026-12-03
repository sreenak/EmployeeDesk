require "test_helper"

class AttendanceGeneratorTest < ActiveSupport::TestCase
  Person = Struct.new(:id, :country_code, :employment_type, :hired_on, keyword_init: true)
  LEAVE = Country::REFERENCE.to_h { |c| [c[:code], c[:annual_leave_days]] }

  def generator(seed: 42) = Seeding::AttendanceGenerator.new(leave_days: LEAVE, seed: seed, today: Date.new(2026, 12, 1))

  def people(count = 300, type: "full_time", hired_on: Date.new(2020, 1, 1))
    codes = LEAVE.keys
    Array.new(count) { |i| Person.new(id: i + 1, country_code: codes[i % codes.size], employment_type: type, hired_on: hired_on) }
  end

  test "covers the 12 full months before today" do
    assert_equal Date.new(2025, 12, 1), generator.months.first
    assert_equal Date.new(2026, 11, 1), generator.months.last
    assert_equal 12, generator.months.size
  end

  test "is deterministic for a seed" do
    assert_equal generator.each(people(20)).map(&:to_h), generator.each(people(20)).map(&:to_h)
  end

  test "leave never exceeds the working days in a month" do
    generator.each(people).each do |row|
      assert_equal AttendanceMonth.working_days_in(row.month), row.working_days
      assert_operator row.paid_leave_days + row.sick_leave_days + row.unpaid_leave_days, :<=, row.working_days
    end
  end

  test "paid leave in a calendar year stays within the country's entitlement" do
    staff = people
    rows = generator.each(staff).to_a
    rows.group_by { |r| [r.employee_id, r.month.year] }.each do |(id, _year), months|
      entitlement = LEAVE.fetch(staff[id - 1].country_code)
      assert_operator months.sum(&:paid_leave_days), :<=, entitlement
    end
  end

  test "contractors have no paid leave" do
    rows = generator.each(people(100, type: "contractor")).to_a
    assert(rows.all? { |r| r.paid_leave_days.zero? })
    assert(rows.any? { |r| r.unpaid_leave_days.positive? })
  end

  test "starts from the first full month after hire" do
    rows = generator.each(people(5, hired_on: Date.new(2026, 6, 15))).to_a
    assert_equal Date.new(2026, 7, 1), rows.map(&:month).min
    assert(generator.each(people(5, hired_on: Date.new(2026, 11, 20))).none?)
  end
end
