class CreateAssessments < ActiveRecord::Migration[8.1]
  def change
    create_table :assessments do |t|
      t.references :person, null: false, foreign_key: true
      t.references :level, null: false, foreign_key: true
      t.string :assessor_kind, null: false
      t.string :period, null: false
      t.string :status, null: false, default: "draft"
      t.text :working_toward
      t.text :need_support
      t.datetime :submitted_at

      t.timestamps
    end
    add_index :assessments, [ :person_id, :period, :assessor_kind ], unique: true, name: "index_assessments_on_person_period_assessor_kind"
  end
end
