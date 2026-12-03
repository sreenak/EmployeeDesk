module Insights
  # People paid far from their peers, using compa-ratio:
  #   compa-ratio = salary / median salary of peers
  #   peers       = same job title in the same country
  # Below LOW is a retention / fairness risk; above HIGH is worth a look too.
  # Peer groups smaller than MIN_PEERS are skipped: their median is noise.
  #
  # One query returns both the page of people and the totals: the peer
  # medians (the expensive part) are computed once, and window counts give
  # the totals before LIMIT applies.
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
        #{outliers_sql}
        SELECT o.*, c.name AS country_name, c.currency
        FROM outliers o
        JOIN countries c ON c.code = o.country_code
        WHERE #{direction_condition}
        ORDER BY ABS(1 - o.ratio) DESC, o.id
        LIMIT :limit
      SQL
      { thresholds: { low: LOW, high: HIGH, min_peers: MIN_PEERS },
        counts: rows.any? ? counts_from(rows.first) : counts,
        employees: rows.map { |r| serialize(r) } }
    end

    # Totals only (used by the overview, and when the page itself is empty).
    def counts
      counts_from(select_rows("#{outliers_sql} SELECT * FROM outliers LIMIT 1", binds).first)
    end

    private

    def binds
      { low: LOW, high: HIGH, min_peers: MIN_PEERS, country: @country, limit: @limit }
    end

    def outliers_sql
      <<~SQL
        WITH peers AS (
          SELECT country_code, job_title, COUNT(*) AS headcount,
                 CAST(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY salary) AS numeric) AS median
          FROM employees
          WHERE (CAST(:country AS text) IS NULL OR country_code = :country)
          GROUP BY country_code, job_title
          HAVING COUNT(*) >= :min_peers
        ),
        scored AS (
          SELECT e.id, e.employee_code, e.full_name, e.job_title, e.department, e.country_code, e.salary,
                 p.median, p.headcount AS peers, e.salary / p.median AS ratio
          FROM employees e
          JOIN peers p ON p.country_code = e.country_code AND p.job_title = e.job_title
        ),
        outliers AS (
          SELECT s.*,
                 COUNT(*) FILTER (WHERE s.ratio < :low) OVER () AS below_total,
                 COUNT(*) FILTER (WHERE s.ratio > :high) OVER () AS above_total
          FROM scored s
          WHERE s.ratio < :low OR s.ratio > :high
        )
      SQL
    end

    def direction_condition
      case @direction
      when "below" then "o.ratio < :low"
      when "above" then "o.ratio > :high"
      else "TRUE"
      end
    end

    def counts_from(row)
      { below: row ? row["below_total"].to_i : 0, above: row ? row["above_total"].to_i : 0 }
    end

    def serialize(row)
      {
        id: row["id"].to_i, employee_code: row["employee_code"], full_name: row["full_name"],
        job_title: row["job_title"], department: row["department"], country_code: row["country_code"],
        country_name: row["country_name"], currency: row["currency"], salary: row["salary"].to_i,
        peer_median: row["median"].to_d.round.to_i, peers: row["peers"].to_i,
        compa_ratio: row["ratio"].to_d.round(3).to_f
      }
    end
  end
end
