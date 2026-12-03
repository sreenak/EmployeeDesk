# Where an employee works. Owns the currency they are paid in and a fixed
# reference rate used only to compare pay across countries in USD.
class Country < ApplicationRecord
  self.primary_key = "code"

  # Single source of truth for country reference data (seeds and test
  # fixtures both read it). usd_per_unit = USD for one unit of local currency:
  # fixed reporting rates, not live FX — see docs/trade-offs.md.
  REFERENCE = [
    { code: "US", name: "United States",  currency: "USD", usd_per_unit: "1.0" },
    { code: "GB", name: "United Kingdom", currency: "GBP", usd_per_unit: "1.27" },
    { code: "DE", name: "Germany",        currency: "EUR", usd_per_unit: "1.08" },
    { code: "NL", name: "Netherlands",    currency: "EUR", usd_per_unit: "1.08" },
    { code: "IN", name: "India",          currency: "INR", usd_per_unit: "0.012" },
    { code: "CA", name: "Canada",         currency: "CAD", usd_per_unit: "0.73" },
    { code: "AU", name: "Australia",      currency: "AUD", usd_per_unit: "0.66" },
    { code: "SG", name: "Singapore",      currency: "SGD", usd_per_unit: "0.74" },
    { code: "BR", name: "Brazil",         currency: "BRL", usd_per_unit: "0.18" },
    { code: "JP", name: "Japan",          currency: "JPY", usd_per_unit: "0.0067" }
  ].freeze

  has_many :employees, foreign_key: :country_code, inverse_of: :country, dependent: :restrict_with_error

  scope :ordered, -> { order(:name) }

  # Idempotent: inserts new countries and refreshes names/currencies/rates.
  def self.sync_reference!
    upsert_all(REFERENCE.map { |c| c.merge(usd_per_unit: BigDecimal(c[:usd_per_unit])) }, unique_by: :code)
  end

  def to_usd(amount)
    return nil if amount.nil?

    (amount * usd_per_unit).round
  end
end
