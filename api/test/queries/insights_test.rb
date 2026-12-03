require "test_helper"

# Small, hand-checkable dataset:
#   Germany  Software Engineer  60k 70k 80k 90k 100k EUR  (median 80k)
#   Germany  Data Analyst       50k 55k EUR
#   India    Software Engineer  1.0M 2.0M INR
class InsightsTest < ActiveSupport::TestCase
  setup do
    @de_engineers = create_salaries([60_000, 70_000, 80_000, 90_000, 100_000],
                                    country_code: "DE", job_title: "Software Engineer", department: "Engineering")
    create_salaries([50_000, 55_000], country_code: "DE", job_title: "Data Analyst", department: "Data")
    create_salaries([1_000_000, 2_000_000], country_code: "IN", job_title: "Software Engineer")
  end

  # --- Country insights ------------------------------------------------------

  test "country summary: min, max, average, median and quartiles in local currency" do
    summary = Insights::CountryInsights.new("de").call[:summary]
    assert_equal({ headcount: 7, min: 50_000, max: 100_000, average: 72_143,
                   p25: 57_500, median: 70_000, p75: 85_000 }, summary)
  end

  test "average salary for a job title in a country" do
    title = Insights::CountryInsights.new("DE", job_title: "Software Engineer").call[:job_title]
    assert_equal "Software Engineer", title[:name]
    assert_equal 80_000, title[:average]
    assert_equal 5, title[:headcount]
    assert_equal [60_000, 100_000], [title[:min], title[:max]]
  end

  test "a job title nobody holds in that country returns an empty summary, not an error" do
    title = Insights::CountryInsights.new("DE", job_title: "Recruiter").call[:job_title]
    assert_equal 0, title[:headcount]
    assert_nil title[:average]
  end

  test "pay bands per job title and department, highest median first" do
    result = Insights::CountryInsights.new("DE").call
    assert_equal ["Software Engineer", "Data Analyst"], result[:by_job_title].map { |r| r[:name] }
    assert_equal 52_500, result[:by_job_title].last[:median]
    assert_equal %w[Engineering Data], result[:by_department].map { |r| r[:name] }
  end

  test "distribution: equal-width buckets covering every employee" do
    buckets = Insights::CountryInsights.new("DE").call[:distribution]
    assert_equal Insights::CountryInsights::BUCKETS, buckets.size
    assert_equal 7, buckets.sum { |b| b[:headcount] }
    assert_equal 50_000, buckets.first[:from]
    assert_equal 100_001, buckets.last[:to]
  end

  test "a country with no employees has an empty distribution" do
    result = Insights::CountryInsights.new("JP").call
    assert_equal 0, result[:summary][:headcount]
    assert_empty result[:distribution]
  end

  # --- Overview --------------------------------------------------------------

  test "overview converts each country to USD for comparison" do
    overview = Insights::Overview.new.call
    assert_equal 9, overview[:headcount]
    assert_equal %w[DE IN], overview[:countries].map { |c| c[:code] }

    germany, india = overview[:countries]
    assert_equal 70_000, germany[:local][:median]
    assert_equal 75_600, germany[:usd][:median]           # 70,000 EUR x 1.08
    assert_equal 1_500_000, india[:local][:median]
    assert_equal 18_000, india[:usd][:median]             # 1.5M INR x 0.012
    assert_equal 545_400 + 36_000, overview[:payroll_usd]
    assert_equal 64_800, overview[:median_usd]            # median of all 9 salaries in USD
    assert_equal [{ name: "Engineering", headcount: 7 }, { name: "Data", headcount: 2 }], overview[:departments]
  end

  # --- Role comparison -------------------------------------------------------

  test "compares one job title across countries, highest USD median first" do
    result = Insights::RoleComparison.new("Software Engineer").call
    assert_equal 7, result[:headcount]
    assert_equal %w[DE IN], result[:countries].map { |c| c[:code] }
    assert_equal 86_400, result[:countries].first[:usd][:median] # 80,000 EUR x 1.08
  end

  # --- Pay review (compa-ratio) ----------------------------------------------

  test "flags people paid more than 20% below or above the peer median" do
    review = Insights::PayReview.new.call
    assert_equal({ below: 1, above: 1 }, review[:counts])

    flagged = review[:employees].to_h { |e| [e[:salary], e[:compa_ratio]] }
    assert_equal({ 60_000 => 0.75, 100_000 => 1.25 }, flagged)
    assert(review[:employees].all? { |e| e[:peer_median] == 80_000 && e[:peers] == 5 })
  end

  test "pay review can show only underpaid people, or one country" do
    assert_equal [60_000], Insights::PayReview.new(direction: "below").call[:employees].map { |e| e[:salary] }
    assert_empty Insights::PayReview.new(country: "IN").call[:employees]
  end

  test "peer groups smaller than five are not judged" do
    create_employee(country_code: "DE", job_title: "Data Analyst", salary: 200_000) # 3 analysts: too few
    assert_equal({ below: 1, above: 1 }, Insights::PayReview.new.counts)
  end

  # --- Pay position of one employee --------------------------------------------

  test "pay position: compa-ratio, percentile and peer band" do
    lowest = @de_engineers.first
    position = Insights::PayPosition.new(lowest).call
    assert_equal 0.75, position[:compa_ratio]
    assert_equal 0, position[:percentile]
    assert_equal 80_000, position[:peers][:median]
    assert position[:reliable]

    assert_equal 60, Insights::PayPosition.new(@de_engineers[3]).call[:percentile] # 3 of 5 earn less
  end

  test "pay position is marked unreliable for small peer groups" do
    analyst = Employee.find_by!(job_title: "Data Analyst", salary: 50_000)
    refute Insights::PayPosition.new(analyst).call[:reliable]
  end
end
