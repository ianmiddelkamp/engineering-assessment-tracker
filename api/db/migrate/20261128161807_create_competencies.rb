class CreateCompetencies < ActiveRecord::Migration[8.1]
  def change
    create_table :competencies do |t|
      t.string :name, null: false
      t.text :description, null: false, default: ""
      t.integer :display_order, null: false, default: 0

      t.timestamps
    end
    add_index :competencies, :name, unique: true
  end
end
