module Insights
  # Everything an HR manager asks about pay in one country:
  #   * min / max / average (+ median, quartiles) for the whole country
  #   * average salary for a given job title in the country
  #   * pay band for every job title and department
  #   * salary distribution (histogram)
  # All amounts in the country's local currency.
  class CountryInsights < BaseQuery
    BUCKETS = 12

    def initialize(country_code, job_title: nil)
      @country = Country.find(country_code.to_s.upcase)
      @job_title = job_title.presence
    end

    def call
      overall = summary
      {
        country: { code: @country.code, name: @country.name, currency: @country.currency,
                   usd_per_unit: @country.usd_per_unit.to_f },
        summary: overall,
        job_title: @job_title && job_title_summary,
        by_job_title: grouped("job_title"),
        by_department: grouped("department"),
        distribution: overall[:headcount].positive? ? distribution(overall) : []
      }
    end

    private

    def summary
      stats_from(select_rows(<<~SQL, code: @country.code).first)
        SELECT #{STATS_SQL} FROM employees e WHERE e.country_code = :code
      SQL
    end

    # Requirement: "average salary for the given job title in a country"
    def job_title_summary
      row = select_rows(<<~SQL, code: @country.code, title: @job_title).first
        SELECT #{STATS_SQL} FROM employees e WHERE e.country_code = :code AND e.job_title = :title
      SQL
      { name: @job_title }.merge(stats_from(row))
    end

    def grouped(column)
      select_rows(<<~SQL, code: @country.code).map { |row| { name: row["name"] }.merge(stats_from(row)) }
        SELECT e.#{column} AS name, #{STATS_SQL}
        FROM employees e WHERE e.country_code = :code
        GROUP BY e.#{column}
        ORDER BY ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY e.salary)) DESC, e.#{column}
      SQL
    end

    # Equal-width salary buckets between the country's min and max.
    def distribution(overall)
      low = overall[:min]
      high = overall[:max] + 1
      width = (high - low).to_f / BUCKETS
      counts = select_rows(<<~SQL, code: @country.code, low: low, high: high, buckets: BUCKETS)
        SELECT width_bucket(e.salary, :low, :high, :buckets) AS bucket, COUNT(*) AS headcount
        FROM employees e WHERE e.country_code = :code
        GROUP BY 1
      SQL
      by_bucket = counts.to_h { |r| [r["bucket"].to_i, r["headcount"].to_i] }
      (1..BUCKETS).map do |i|
        { from: (low + ((i - 1) * width)).round, to: (low + (i * width)).round, headcount: by_bucket.fetch(i, 0) }
      end
    end
  end
end
