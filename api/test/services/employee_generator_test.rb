require "test_helper"

class EmployeeGeneratorTest < ActiveSupport::TestCase
  RATES = Country::REFERENCE.to_h { |c| [c[:code], c[:usd_per_unit].to_f] }

  def generator(seed: 42, first_names: %w[Asha Liam Mei], last_names: %w[Rao Chen Silva])
    Seeding::EmployeeGenerator.new(first_names: first_names, last_names: last_names, usd_rates: RATES, seed: seed)
  end

  test "same seed produces identical rows" do
    assert_equal generator.each(50).map(&:to_h), generator.each(50).map(&:to_h)
  end

  test "different seeds produce different rows" do
    refute_equal generator(seed: 1).each(20).map(&:to_h), generator(seed: 2).each(20).map(&:to_h)
  end

  test "full names combine a first name and a last name from the lists" do
    generator.each(100).each do |row|
      first, last = row.full_name.split(" ", 2)
      assert_includes %w[Asha Liam Mei], first
      assert_includes %w[Rao Chen Silva], last
    end
  end

  test "emails are unique even when names repeat" do
    emails = generator.each(500).map(&:email)
    assert_equal emails.size, emails.uniq.size
    assert(emails.all? { |e| e.match?(/\A[a-z.]+\d*@employeedesk\.example\z/) })
  end

  test "every row passes the Employee model's validations" do
    generator.each(200).each do |row|
      employee = Employee.new(row.to_h)
      employee.validate
      assert_empty employee.errors.full_messages - ["Email has already been taken"], row.to_h.inspect
    end
  end

  test "salaries are rounded to three significant figures in local currency" do
    generator.each(200).each do |row|
      digits = row.salary.to_s.sub(/0+\z/, "")
      assert digits.length <= 3, "#{row.salary} is not rounded"
    end
  end

  test "pay follows the role and country, so a US engineer out-earns an Indian one in USD" do
    rows = generator(seed: 7).each(3_000).select { |r| r.job_title == "Software Engineer" }
    median_usd = lambda do |code|
      sorted = rows.select { |r| r.country_code == code }.map { |r| r.salary * RATES[code] }.sort
      sorted[sorted.size / 2]
    end
    assert_operator median_usd.("US"), :>, median_usd.("IN") * 2
  end

  test "hire dates stay within the tenure window and never in the future" do
    today = Date.new(2026, 1, 1)
    generator.each(300).each do |row|
      assert row.hired_on <= today
      assert row.hired_on >= today - (365 * Seeding::EmployeeGenerator::MAX_TENURE_YEARS)
    end
  end

  test "rejects empty name lists" do
    assert_raises(ArgumentError) { generator(first_names: []) }
  end
end
