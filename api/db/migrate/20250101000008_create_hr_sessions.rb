# One row per signed-in browser. Only a SHA-256 digest of the bearer token is
# stored, so a leaked database cannot be replayed as sessions.
class CreateHrSessions < ActiveRecord::Migration[8.0]
  def change
    create_table :hr_sessions do |t|
      t.references :hr_user, null: false, foreign_key: { on_delete: :cascade }
      t.string :token_digest, null: false
      t.datetime :expires_at, null: false
      t.timestamps
    end
    add_index :hr_sessions, :token_digest, unique: true
  end
end
