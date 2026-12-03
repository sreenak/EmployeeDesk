module Insights
  # Organisation-wide picture: headcount and pay per country, in local
  # currency and in USD so countries can be compared side by side.
  class Overview < BaseQuery
    def call
      countries = country_rows
      {
        headcount: countries.sum { |c| c[:headcount] },
        payroll_usd: countries.sum { |c| c[:payroll_usd] },
        median_usd: org_median_usd,
        countries: countries,
        departments: departments,
        pay_review: PayReview.new.counts,
        compensation: compensation,
        workforce: workforce,
        attendance: attendance_trend
      }
    end

    private

    def country_rows
      rows = select_rows(<<~SQL)
        SELECT c.code, c.name, c.currency, c.usd_per_unit,
               SUM(e.salary) AS payroll, #{STATS_SQL}
        FROM employees e
        JOIN countries c ON c.code = e.country_code
        GROUP BY c.code, c.name, c.currency, c.usd_per_unit
        ORDER BY COUNT(*) DESC, c.name
      SQL
      rows.map do |row|
        rate = row["usd_per_unit"].to_d
        stats = stats_from(row)
        {
          code: row["code"], name: row["name"], currency: row["currency"], usd_per_unit: rate.to_f,
          headcount: stats[:headcount],
          local: stats.except(:headcount),
          usd: usd(stats, rate),
          payroll_usd: (row["payroll"].to_d * rate).round
        }
      end
    end

    def departments
      Employee.group(:department).order(Arel.sql("COUNT(*) DESC"), :department).count
              .map { |name, headcount| { name: name, headcount: headcount } }
    end

    # Annual cost if everyone hits their bonus target, in USD.
    def compensation
      row = select_rows(<<~SQL).first
        SELECT ROUND(SUM(e.salary * c.usd_per_unit)) AS base,
               ROUND(SUM(e.allowances * c.usd_per_unit)) AS allowances,
               ROUND(SUM(ROUND(e.salary * e.bonus_target_percent / 100.0) * c.usd_per_unit)) AS bonus_target
        FROM employees e JOIN countries c ON c.code = e.country_code
      SQL
      base, allowances, bonus = %w[base allowances bonus_target].map { |k| row[k].to_i }
      { base_usd: base, allowances_usd: allowances, bonus_target_usd: bonus, total_target_usd: base + allowances + bonus }
    end

    def workforce
      modes = Employee.group(:work_mode).count
      managers = Employee.where.not(manager_id: nil).distinct.count(:manager_id)
      reports = Employee.where.not(manager_id: nil).count
      {
        work_modes: Employee::WORK_MODES.map { |m| { mode: m, headcount: modes.fetch(m, 0) } },
        employment_types: Employee.group(:employment_type).order(:employment_type).count
                                  .map { |type, n| { type: type, headcount: n } },
        managers: managers,
        average_team_size: managers.zero? ? nil : (reports.to_f / managers).round(1)
      }
    end

    # The last 12 months of attendance across the organisation, with the pay
    # lost to unpaid leave (base / 12 / working days per unpaid day) in USD.
    # Totals come from attendance alone; only the ~15% of rows with unpaid
    # leave are joined to salaries, in float8 (numeric division was half the
    # cost). 97 ms -> 39 ms on 103,000 rows; see docs/performance.md.
    def attendance_trend
      select_rows(<<~SQL).map do |row|
        WITH bounds AS (
          SELECT MAX(month) - INTERVAL '12 months' AS after FROM attendance_months
        ),
        totals AS (
          SELECT a.month,
                 SUM(a.working_days) AS working_days,
                 SUM(a.working_days - a.paid_leave_days - a.sick_leave_days - a.unpaid_leave_days) AS present_days,
                 SUM(a.paid_leave_days) AS paid_leave_days,
                 SUM(a.sick_leave_days) AS sick_leave_days,
                 SUM(a.unpaid_leave_days) AS unpaid_leave_days,
                 COUNT(*) FILTER (WHERE a.unpaid_leave_days > 0) AS people_with_unpaid_leave
          FROM attendance_months a, bounds
          WHERE a.month > bounds.after
          GROUP BY a.month
        ),
        lost AS (
          SELECT a.month,
                 SUM(e.salary::float8 / 12 / a.working_days * a.unpaid_leave_days * c.usd_per_unit::float8) AS usd
          FROM attendance_months a
          JOIN employees e ON e.id = a.employee_id
          JOIN countries c ON c.code = e.country_code, bounds
          WHERE a.unpaid_leave_days > 0 AND a.month > bounds.after
          GROUP BY a.month
        )
        SELECT t.*, ROUND(COALESCE(lost.usd, 0)) AS loss_of_pay_usd
        FROM totals t LEFT JOIN lost USING (month)
        ORDER BY t.month
      SQL
        working = row["working_days"].to_i
        present = row["present_days"].to_i
        {
          month: row["month"].to_s,
          attendance_rate: working.zero? ? nil : (100.0 * present / working).round(1),
          **%w[working_days present_days paid_leave_days sick_leave_days unpaid_leave_days
               people_with_unpaid_leave loss_of_pay_usd].to_h { |k| [k.to_sym, row[k].to_i] }
        }
      end
    end

    def org_median_usd
      row = select_rows(<<~SQL).first
        SELECT ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY e.salary * c.usd_per_unit)) AS median
        FROM employees e JOIN countries c ON c.code = e.country_code
      SQL
      row && row["median"]&.to_i
    end
  end
end
