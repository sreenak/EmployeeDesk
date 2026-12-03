module Insights
  # Where one employee sits among peers (same job title, same country):
  # the peer pay band, compa-ratio and percentile rank.
  class PayPosition < BaseQuery
    def initialize(employee)
      @employee = employee
    end

    def call
      binds = { code: @employee.country_code, title: @employee.job_title, salary: @employee.salary }
      row = select_rows(<<~SQL, binds).first
        SELECT #{STATS_SQL},
               ROUND(100.0 * COUNT(*) FILTER (WHERE e.salary < :salary) / COUNT(*)) AS percentile
        FROM employees e
        WHERE e.country_code = :code AND e.job_title = :title
      SQL
      stats = stats_from(row)
      median = stats[:median]
      {
        peer_group: { job_title: @employee.job_title, country_code: @employee.country_code },
        peers: stats,
        compa_ratio: median&.positive? ? (@employee.salary.to_d / median).round(3).to_f : nil,
        percentile: row["percentile"]&.to_i,
        reliable: stats[:headcount] >= PayReview::MIN_PEERS
      }
    end
  end
end
