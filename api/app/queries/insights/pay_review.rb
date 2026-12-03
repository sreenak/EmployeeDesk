module Insights
  # People paid far from their peers, using compa-ratio:
  #   compa-ratio = salary / median salary of peers
  #   peers       = same job title in the same country
  # Below LOW is a retention / fairness risk; above HIGH is worth a look too.
  # Peer groups smaller than MIN_PEERS are skipped: their median is noise.
  class PayReview < BaseQuery
    LOW = 0.8
    HIGH = 1.2
    MIN_PEERS = 5

    def initialize(country: nil, direction: nil, limit: 100)
      @country = country.presence&.upcase
      @direction = direction.presence
      @limit = limit.to_i.clamp(1, 500)
    end

    def call
      rows = select_rows(<<~SQL, binds)
        #{peers_cte}
        SELECT e.id, e.employee_code, e.full_name, e.job_title, e.department, e.country_code,
               c.name AS country_name, c.currency, e.salary,
               p.median, p.headcount AS peers,
               ROUND(e.salary / p.median, 3) AS compa_ratio
        FROM employees e
        JOIN peers p ON p.country_code = e.country_code AND p.job_title = e.job_title
        JOIN countries c ON c.code = e.country_code
        WHERE #{outlier_condition}
        ORDER BY ABS(1 - e.salary / p.median) DESC, e.id
        LIMIT :limit
      SQL
      { thresholds: { low: LOW, high: HIGH, min_peers: MIN_PEERS },
        counts: counts,
        employees: rows.map { |r| serialize(r) } }
    end

    def counts
      row = select_rows(<<~SQL, binds).first
        #{peers_cte}
        SELECT COUNT(*) FILTER (WHERE e.salary < :low * p.median) AS below,
               COUNT(*) FILTER (WHERE e.salary > :high * p.median) AS above
        FROM employees e
        JOIN peers p ON p.country_code = e.country_code AND p.job_title = e.job_title
      SQL
      { below: row["below"].to_i, above: row["above"].to_i }
    end

    private

    def binds
      { low: LOW, high: HIGH, min_peers: MIN_PEERS, country: @country, limit: @limit }
    end

    def peers_cte
      <<~SQL
        WITH peers AS (
          SELECT country_code, job_title, COUNT(*) AS headcount,
                 CAST(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY salary) AS numeric) AS median
          FROM employees
          WHERE (CAST(:country AS text) IS NULL OR country_code = :country)
          GROUP BY country_code, job_title
          HAVING COUNT(*) >= :min_peers
        )
      SQL
    end

    def outlier_condition
      case @direction
      when "below" then "e.salary < :low * p.median"
      when "above" then "e.salary > :high * p.median"
      else "(e.salary < :low * p.median OR e.salary > :high * p.median)"
      end
    end

    def serialize(row)
      {
        id: row["id"].to_i, employee_code: row["employee_code"], full_name: row["full_name"],
        job_title: row["job_title"], department: row["department"], country_code: row["country_code"],
        country_name: row["country_name"], currency: row["currency"], salary: row["salary"].to_i,
        peer_median: row["median"].to_d.round.to_i, peers: row["peers"].to_i,
        compa_ratio: row["compa_ratio"].to_f
      }
    end
  end
end
