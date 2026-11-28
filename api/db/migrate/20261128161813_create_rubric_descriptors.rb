class CreateRubricDescriptors < ActiveRecord::Migration[8.1]
  def change
    create_table :rubric_descriptors do |t|
      t.references :competency, null: false, foreign_key: true
      t.references :level, null: false, foreign_key: true
      t.text :behavior_text, null: false
      t.integer :rubric_version, null: false, default: 1

      t.timestamps
    end
    add_index :rubric_descriptors, [ :competency_id, :level_id, :rubric_version ], unique: true, name: "index_rubric_descriptors_on_competency_level_version"
  end
end
