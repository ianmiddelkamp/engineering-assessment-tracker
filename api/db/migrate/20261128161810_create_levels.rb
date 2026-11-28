class CreateLevels < ActiveRecord::Migration[8.1]
  def change
    create_table :levels do |t|
      t.string :name, null: false
      t.integer :display_order, null: false, default: 0

      t.timestamps
    end
    add_index :levels, :name, unique: true
  end
end
