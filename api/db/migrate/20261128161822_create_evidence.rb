class CreateEvidence < ActiveRecord::Migration[8.1]
  def change
    create_table :evidences do |t|
      t.references :person, null: false, foreign_key: true
      t.string :source_type, null: false
      t.string :source_ref
      t.text :raw_content, null: false
      t.date :occurred_on, null: false

      t.timestamps
    end
  end
end
