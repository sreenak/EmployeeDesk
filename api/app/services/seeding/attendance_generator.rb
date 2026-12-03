module Seeding
  # Deterministic monthly attendance for generated employees: the 12 full
  # months before `today`, starting from the first full month after hire.
  #
  # Full-time staff take most of their country's paid leave, spread over the
  # year with peaks in summer and December, a few sick days, and occasionally
  # unpaid leave. Contractors have no paid
  # leave, so all their time off is unpaid.
  class AttendanceGenerator
    Row = Struct.new(:employee_id, :month, :working_days, :paid_leave_days, :sick_leave_days,
                     :unpaid_leave_days, keyword_init: true)

    MONTHS = 12
    WORKING_DAYS_PER_YEAR = 250
    # Leave clusters in summer and around the year end; averages ~1 over a year.
    SEASON = { 1 => 0.8, 2 => 0.8, 3 => 0.9, 4 => 1.0, 5 => 1.0, 6 => 1.1,
               7 => 1.3, 8 => 1.4, 9 => 0.9, 10 => 0.9, 11 => 0.8, 12 => 1.4 }.freeze
    SICK_DAY_RATE = 0.02 # ~5 days a year
    UNPAID_MONTH_CHANCE = 0.05
    CONTRACTOR_OFF_RATE = 0.05

    def initialize(leave_days:, seed: 42, today: EmployeeGenerator::TODAY)
      @leave_days = leave_days # { "IN" => 24, ... }
      @random = Random.new(seed + 1) # separate stream: employee rows don't change
      last = today.beginning_of_month.prev_month
      @months = (0...MONTHS).map { |i| last << (MONTHS - 1 - i) }
      @working_days = @months.to_h { |m| [m, AttendanceMonth.working_days_in(m)] }
    end

    attr_reader :months

    # employees: rows responding to id, country_code, employment_type, hired_on
    def each(employees)
      return enum_for(:each, employees) unless block_given?

      employees.each do |e|
        contractor = e.employment_type == "contractor"
        allowance = contractor ? 0 : @leave_days.fetch(e.country_code, 20)
        budget = (allowance * (0.55 + (0.45 * @random.rand))).round # most people use most of their leave
        used = Hash.new(0)
        @months.each do |month|
          next if month <= e.hired_on # first full month after hire

          yield build(e.id, month, contractor, budget, used)
        end
      end
    end

    private

    def build(employee_id, month, contractor, budget, used)
      working = @working_days.fetch(month)
      sick = days(working, SICK_DAY_RATE)
      if contractor
        paid = 0
        unpaid = days(working, CONTRACTOR_OFF_RATE)
      else
        remaining = month.month == 1 ? (used[month.year] = 0; budget) : budget - used[month.year]
        rate = budget.to_f / WORKING_DAYS_PER_YEAR * SEASON.fetch(month.month)
        paid = [days(working, rate), remaining].min.clamp(0, working)
        used[month.year] += paid
        unpaid = @random.rand < UNPAID_MONTH_CHANCE ? 1 + @random.rand(3) : 0
      end
      sick = [sick, working - paid].min
      unpaid = [unpaid, working - paid - sick].min
      Row.new(employee_id: employee_id, month: month, working_days: working,
              paid_leave_days: paid, sick_leave_days: sick, unpaid_leave_days: unpaid)
    end

    # Days off in a month: Poisson with mean working days x rate, by inversion
    # (one random number per draw instead of one per working day), capped at
    # the working days.
    def days(working, rate)
      mean = working * rate
      target = @random.rand
      k = 0
      p = Math.exp(-mean)
      cumulative = p
      while cumulative < target && k < working
        k += 1
        p *= mean / k
        cumulative += p
      end
      k
    end
  end
end
