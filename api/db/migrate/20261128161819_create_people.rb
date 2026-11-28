class CreatePeople < ActiveRecord::Migration[8.1]
  def change
    create_table :people do |t|
      t.string :name, null: false
      t.boolean :is_self, null: false, default: false
      t.references :current_level, null: false, foreign_key: { to_table: :levels }
      t.string :title
      t.boolean :active, null: false, default: true

      t.timestamps
    end
  end
end
