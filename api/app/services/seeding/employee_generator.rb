require "date"

module Seeding
  # Generates realistic, deterministic employee rows. Pure Ruby (no database),
  # so it is fast to test and the same seed always gives the same 10,000
  # people on every engineer's machine.
  #
  # Pay model (all amounts annual):
  #   usd   = role base (US level) x country cost factor x experience x noise
  #   local = usd / country USD rate, rounded to a "payroll-looking" step
  # About 3% of people are deliberately placed off-band so the pay review has
  # real cases to surface.
  #
  # Reporting lines: within each country + department, people are ranked by
  # seniority (employees before contractors, a manager title first, then
  # longest tenure) and arranged in a
  # tree of at most eight direct reports each, so the most senior person heads
  # the team.
  class EmployeeGenerator
    Row = Struct.new(:id, :full_name, :email, :job_title, :department, :country_code, :salary,
                     :employment_type, :hired_on, :work_mode, :allowances, :bonus_target_percent,
                     :manager_id, keyword_init: true)

    Role = Struct.new(:title, :department, :base_usd, :weight, keyword_init: true)

    ROLES = [
      Role.new(title: "Software Engineer",           department: "Engineering",      base_usd: 125_000, weight: 18),
      Role.new(title: "Senior Software Engineer",    department: "Engineering",      base_usd: 165_000, weight: 12),
      Role.new(title: "Staff Engineer",              department: "Engineering",      base_usd: 215_000, weight: 3),
      Role.new(title: "Engineering Manager",         department: "Engineering",      base_usd: 205_000, weight: 3),
      Role.new(title: "QA Engineer",                 department: "Engineering",      base_usd: 98_000,  weight: 5),
      Role.new(title: "DevOps Engineer",             department: "Engineering",      base_usd: 140_000, weight: 4),
      Role.new(title: "Data Analyst",                department: "Data",             base_usd: 92_000,  weight: 5),
      Role.new(title: "Data Scientist",              department: "Data",             base_usd: 150_000, weight: 3),
      Role.new(title: "Product Manager",             department: "Product",          base_usd: 160_000, weight: 4),
      Role.new(title: "Product Designer",            department: "Design",           base_usd: 128_000, weight: 3),
      Role.new(title: "Sales Executive",             department: "Sales",            base_usd: 90_000,  weight: 9),
      Role.new(title: "Account Manager",             department: "Sales",            base_usd: 98_000,  weight: 5),
      Role.new(title: "Marketing Manager",           department: "Marketing",        base_usd: 120_000, weight: 3),
      Role.new(title: "Customer Support Specialist", department: "Customer Support", base_usd: 55_000,  weight: 10),
      Role.new(title: "Recruiter",                   department: "People",           base_usd: 80_000,  weight: 2),
      Role.new(title: "HR Business Partner",         department: "People",           base_usd: 110_000, weight: 2),
      Role.new(title: "Accountant",                  department: "Finance",          base_usd: 85_000,  weight: 4),
      Role.new(title: "Finance Manager",             department: "Finance",          base_usd: 140_000, weight: 2)
    ].freeze

    # Share of the workforce per country, and pay level relative to the US.
    COUNTRY_WEIGHTS = { "US" => 30, "IN" => 22, "GB" => 10, "DE" => 8, "CA" => 7,
                        "NL" => 5, "BR" => 5, "AU" => 5, "SG" => 4, "JP" => 4 }.freeze
    COST_FACTOR = { "US" => 1.0, "IN" => 0.27, "GB" => 0.78, "DE" => 0.82, "CA" => 0.8,
                    "NL" => 0.8, "BR" => 0.33, "AU" => 0.85, "SG" => 0.85, "JP" => 0.68 }.freeze

    # Fixed allowances as a share of base pay (e.g. India's HRA and special allowance).
    ALLOWANCE_SHARE = Hash.new(0.06).merge("IN" => 0.30, "BR" => 0.15, "SG" => 0.10, "JP" => 0.10).freeze
    BONUS_TARGET = Hash.new(8).merge(
      "Staff Engineer" => 15, "Engineering Manager" => 15, "Finance Manager" => 15, "Marketing Manager" => 12,
      "Product Manager" => 12, "Senior Software Engineer" => 10, "Data Scientist" => 10,
      "Sales Executive" => 20, "Account Manager" => 15, "Customer Support Specialist" => 5
    ).freeze
    WORK_MODES = { "hybrid" => 55, "onsite" => 27, "remote" => 18 }.freeze
    MANAGER_TITLES = ["Engineering Manager", "Finance Manager", "Marketing Manager"].freeze
    TEAM_SIZE = 8
    TODAY = Date.new(2026, 12, 1)

    CONTRACTOR_SHARE = 0.08
    OFF_BAND_SHARE = 0.03
    MAX_TENURE_YEARS = 12
    EMAIL_DOMAIN = "employeedesk.example".freeze

    # usd_rates: { "IN" => 0.012, ... } (USD per unit of local currency)
    def initialize(first_names:, last_names:, usd_rates:, seed: 42, today: TODAY)
      raise ArgumentError, "first_names is empty" if first_names.empty?
      raise ArgumentError, "last_names is empty" if last_names.empty?

      @first_names = first_names
      @last_names = last_names
      @usd_rates = usd_rates
      @today = today
      @random = Random.new(seed)
      @emails = Hash.new(0)
      @roles = weighted(ROLES.to_h { |r| [r, r.weight] })
      @countries = weighted(COUNTRY_WEIGHTS.select { |code, _| usd_rates.key?(code) })
      @work_modes = weighted(WORK_MODES)
    end

    def self.from_files(first_names_path:, last_names_path:, **options)
      read = ->(path) { File.readlines(path, chomp: true).map(&:strip).reject(&:empty?).uniq }
      new(first_names: read.(first_names_path), last_names: read.(last_names_path), **options)
    end

    # Yields count rows (ids 1..count, managers assigned); returns an
    # Enumerator when no block is given. Rows are built in memory first because
    # reporting lines depend on the whole team (10,000 rows is ~5 MB).
    def each(count, &)
      return enum_for(:each, count) unless block_given?

      rows = Array.new(count) { |i| build_row(i + 1) }
      assign_managers(rows)
      rows.each(&)
    end

    private

    def build_row(id)
      first = @first_names[@random.rand(@first_names.size)]
      last = @last_names[@random.rand(@last_names.size)]
      role = pick(@roles)
      country = pick(@countries)
      hired_on = random_hire_date
      contractor = @random.rand < CONTRACTOR_SHARE

      salary = local_salary(role, country, hired_on, contractor)
      Row.new(
        id: id,
        full_name: "#{first} #{last}",
        email: unique_email(first, last),
        job_title: role.title,
        department: role.department,
        country_code: country,
        salary: salary,
        employment_type: contractor ? "contractor" : "full_time",
        hired_on: hired_on,
        work_mode: pick(@work_modes),
        allowances: contractor ? 0 : round_for_payroll(salary * ALLOWANCE_SHARE[country]),
        bonus_target_percent: contractor ? 0 : BONUS_TARGET[role.title]
      )
    end

    # Ranked by seniority, the team forms a tree where person i reports to
    # person (i - 1) / TEAM_SIZE (contractors rank last, so they never manage): nobody has more than TEAM_SIZE direct
    # reports, more senior people sit higher, and depth grows only with the
    # log of team size (US Engineering, ~1,300 people, is 4 levels).
    def assign_managers(rows)
      rows.group_by { |r| [r.country_code, r.department] }.each_value do |team|
        ranked = team.sort_by do |r|
          [r.employment_type == "contractor" ? 1 : 0, MANAGER_TITLES.include?(r.job_title) ? 0 : 1, r.hired_on, r.id]
        end
        ranked.each_with_index do |member, i|
          member.manager_id = i.zero? ? nil : ranked[(i - 1) / TEAM_SIZE].id
        end
      end
    end

    def local_salary(role, country, hired_on, contractor)
      years = (@today - hired_on) / 365.25
      experience = 0.93 + (0.016 * [years, 10].min) # up to ~+16% for long tenure
      usd = role.base_usd * COST_FACTOR.fetch(country) * experience * noise
      usd *= 1.04 if contractor # contract rates carry a small premium
      usd *= off_band_factor if @random.rand < OFF_BAND_SHARE
      round_for_payroll(usd / @usd_rates.fetch(country))
    end

    # Roughly normal, mean 1, sd ~0.05 (sum of uniforms), clamped.
    def noise
      sum = Array.new(6) { @random.rand }.sum
      (1 + ((sum - 3) * 0.075)).clamp(0.82, 1.18)
    end

    def off_band_factor = @random.rand < 0.6 ? 0.68 : 1.32

    # Earlier hires are rarer: tenure skews towards recent years.
    def random_hire_date
      days = (MAX_TENURE_YEARS * 365 * (@random.rand**1.6)).to_i
      @today - days
    end

    # 84_321 -> 84_300 ; 2_345_678 (INR) -> 2_350_000 ; keeps 3 significant figures
    def round_for_payroll(amount)
      step = 10**[amount.round.to_s.length - 3, 0].max
      [(amount / step).round * step, step].max
    end

    def unique_email(first, last)
      local = "#{first}.#{last}".downcase.unicode_normalize(:nfkd).gsub(/[^a-z.]/, "")
      @emails[local] += 1
      suffix = @emails[local] == 1 ? "" : @emails[local].to_s
      "#{local}#{suffix}@#{EMAIL_DOMAIN}"
    end

    # Cumulative weights for O(log n) weighted picks.
    def weighted(weights)
      total = 0
      weights.map { |item, w| [item, total += w] }.then { |cum| { items: cum, total: total } }
    end

    def pick(table)
      target = @random.rand * table[:total]
      table[:items].bsearch { |_, cum| cum > target }.first
    end
  end
end
