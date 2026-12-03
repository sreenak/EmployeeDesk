module Insights
  # One job title across every country, in local currency and in USD —
  # "what does a Data Scientist cost us in India vs the US?"
  class RoleComparison < BaseQuery
    def initialize(job_title)
      @job_title = job_title.to_s.squish
    end

    def call
      rows = select_rows(<<~SQL, title: @job_title)
        SELECT c.code, c.name, c.currency, c.usd_per_unit, #{STATS_SQL}
        FROM employees e JOIN countries c ON c.code = e.country_code
        WHERE e.job_title = :title
        GROUP BY c.code, c.name, c.currency, c.usd_per_unit
      SQL
      countries = rows.map do |row|
        rate = row["usd_per_unit"].to_d
        stats = stats_from(row)
        { code: row["code"], name: row["name"], currency: row["currency"],
          headcount: stats[:headcount], local: stats.except(:headcount), usd: usd(stats, rate) }
      end
      { job_title: @job_title, headcount: countries.sum { |c| c[:headcount] },
        countries: countries.sort_by { |c| -c[:usd][:median].to_i } }
    end
  end
end
