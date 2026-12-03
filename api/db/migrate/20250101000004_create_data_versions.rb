# A version number per dataset, bumped in the same transaction as every
# write. Caches are keyed on it, so they can never serve data older than
# the last committed change (unlike count + max(updated_at), which can
# repeat after deletes).
class CreateDataVersions < ActiveRecord::Migration[8.0]
  def change
    create_table :data_versions, id: false do |t|
      t.string :name, null: false, primary_key: true
      t.bigint :version, null: false, default: 0
    end
  end
end
