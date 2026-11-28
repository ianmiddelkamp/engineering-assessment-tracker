class CreateNoteSuggestions < ActiveRecord::Migration[8.1]
  def change
    create_table :note_suggestions do |t|
      t.references :evidence, null: false, foreign_key: true
      t.references :person, null: false, foreign_key: true
      t.references :competency, foreign_key: true
      t.string :kind
      t.text :body, null: false
      t.string :status, null: false, default: "pending"

      t.timestamps
    end
  end
end
