# Monotonic version per dataset (one row per name). Bumped inside the writing
# transaction, so the new version becomes visible exactly when the data does.
class DataVersion < ApplicationRecord
  self.primary_key = "name"

  def self.current(name = "employees")
    where(name: name).pick(:version) || 0
  end

  def self.bump!(name = "employees")
    connection.exec_query(sanitize_sql_array([<<~SQL, name]))
      INSERT INTO data_versions (name, version) VALUES (?, 1)
      ON CONFLICT (name) DO UPDATE SET version = data_versions.version + 1
    SQL
  end
end
