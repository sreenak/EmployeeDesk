module Insights
  # Shared helpers for the insight queries. All aggregation happens in
  # Postgres: one round-trip per view, using the (country_code, job_title)
  # indexes, instead of loading 10,000 rows into Ruby.
  class BaseQuery
    # Summary statistics over employees.salary for the current GROUP BY.
    # Medians and quartiles sit next to the average because pay is skewed.
    STATS_SQL = <<~SQL.squish
      COUNT(*) AS headcount,
      MIN(e.salary) AS min,
      MAX(e.salary) AS max,
      ROUND(AVG(e.salary)) AS average,
      ROUND(PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY e.salary)) AS p25,
      ROUND(PERCENTILE_CONT(0.5)  WITHIN GROUP (ORDER BY e.salary)) AS median,
      ROUND(PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY e.salary)) AS p75
    SQL

    STAT_KEYS = %w[headcount min max average p25 median p75].freeze
    MONEY_KEYS = %w[min max average p25 median p75].freeze

    private

    def select_rows(sql, binds = {})
      query = ActiveRecord::Base.sanitize_sql_array([sql, binds])
      ActiveRecord::Base.connection.select_all(query).to_a
    end

    # Postgres returns numerics as strings/BigDecimal; the API speaks integers.
    def stats_from(row)
      STAT_KEYS.to_h { |k| [k.to_sym, row[k].nil? ? nil : row[k].to_i] }
    end

    # Same statistics converted to USD with the country's reference rate.
    def usd(stats, rate)
      MONEY_KEYS.to_h { |k| [k.to_sym, stats[k.to_sym] && (stats[k.to_sym] * rate).round] }
    end
  end
end
