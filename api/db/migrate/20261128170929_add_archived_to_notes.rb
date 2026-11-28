class AddArchivedToNotes < ActiveRecord::Migration[8.1]
  def change
    add_column :notes, :archived, :boolean, null: false, default: false
    add_index :notes, :archived
  end
end
