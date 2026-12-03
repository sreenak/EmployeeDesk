# Reference data: where people work, which currency they are paid in, and a
# fixed reference rate used only for cross-country (USD) comparisons.
# Rows come from Country::REFERENCE via db/seeds.rb (schema loads carry no data).
class CreateCountries < ActiveRecord::Migration[8.0]
  def up
    create_table :countries, id: false do |t|
      t.string  :code, limit: 2, null: false, primary_key: true # ISO 3166-1 alpha-2
      t.string  :name, null: false
      t.string  :currency, limit: 3, null: false                # ISO 4217
      t.decimal :usd_per_unit, precision: 12, scale: 6, null: false
    end
    add_check_constraint :countries, "usd_per_unit > 0", name: "countries_usd_rate_positive"
  end

  def down
    drop_table :countries
  end
end
