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
        pay_review: PayReview.new.counts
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

    def org_median_usd
      row = select_rows(<<~SQL).first
        SELECT ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY e.salary * c.usd_per_unit)) AS median
        FROM employees e JOIN countries c ON c.code = e.country_code
      SQL
      row && row["median"]&.to_i
    end
  end
end
