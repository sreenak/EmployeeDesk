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
      employee = Employee.new(row.to_h.except(:id, :manager_id)) # reporting lines are checked below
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
    today = Seeding::EmployeeGenerator::TODAY
    generator.each(300).each do |row|
      assert row.hired_on <= today
      assert row.hired_on >= today - (365 * Seeding::EmployeeGenerator::MAX_TENURE_YEARS)
    end
  end

  test "ids run from 1 to the count" do
    assert_equal (1..120).to_a, generator.each(120).map(&:id)
  end

  test "everyone except one head per country and department reports to someone in the same team" do
    rows = generator(seed: 5).each(2_000).to_a
    by_id = rows.index_by(&:id)
    teams = rows.group_by { |r| [r.country_code, r.department] }

    assert_equal teams.size, rows.count { |r| r.manager_id.nil? }
    rows.select(&:manager_id).each do |row|
      manager = by_id.fetch(row.manager_id)
      refute_equal row.id, manager.id
      assert_equal [row.country_code, row.department], [manager.country_code, manager.department]
    end
  end

  test "reporting lines have no loops and stay shallow" do
    rows = generator(seed: 5).each(3_000).to_a
    by_id = rows.index_by(&:id)
    rows.each do |row|
      depth = 0
      node = row
      node = by_id[node.manager_id] while node.manager_id && (depth += 1) < 20
      assert_operator depth, :<=, 4, "#{row.full_name} is #{depth} levels deep"
    end
  end

  test "nobody has more than eight direct reports, and seniors manage juniors" do
    rows = generator(seed: 5).each(3_000).to_a
    by_id = rows.index_by(&:id)
    assert_operator rows.filter_map(&:manager_id).tally.values.max, :<=, Seeding::EmployeeGenerator::TEAM_SIZE
    with_manager = rows.select(&:manager_id)
    # Manager titles outrank tenure, so a few managers joined after their reports.
    earlier = with_manager.count { |r| by_id[r.manager_id].hired_on <= r.hired_on }
    assert_operator earlier, :>=, with_manager.size * 0.75
  end

  test "contractors never manage anyone" do
    rows = generator(seed: 5).each(3_000).to_a
    managers = rows.filter_map(&:manager_id).uniq
    contractor_ids = rows.select { |r| r.employment_type == "contractor" }.map(&:id)
    assert_empty managers & contractor_ids
  end

  test "contractors get no allowances or bonus; employees get both" do
    rows = generator.each(1_000).to_a
    contractors, staff = rows.partition { |r| r.employment_type == "contractor" }
    assert(contractors.all? { |r| r.allowances.zero? && r.bonus_target_percent.zero? })
    assert(staff.all? { |r| r.allowances.positive? && r.bonus_target_percent.positive? })
    assert_equal Employee::WORK_MODES.sort, rows.map(&:work_mode).uniq.sort
  end

  test "rejects empty name lists" do
    assert_raises(ArgumentError) { generator(first_names: []) }
  end
end
