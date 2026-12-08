# The people who can sign in to the portal (HR staff), kept apart from the
# employees whose records they manage.
class CreateHrUsers < ActiveRecord::Migration[8.0]
  def change
    create_table :hr_users do |t|
      t.string :name, null: false
      t.string :title, null: false, default: "HR Manager"
      t.string :team, null: false, default: "People Operations"
      t.string :email, null: false
      t.string :password_digest, null: false
      t.timestamps
    end
    add_index :hr_users, :email, unique: true
  end
end
