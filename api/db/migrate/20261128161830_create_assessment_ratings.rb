class CreateAssessmentRatings < ActiveRecord::Migration[8.1]
  def change
    create_table :assessment_ratings do |t|
      t.references :assessment, null: false, foreign_key: true
      t.references :competency, null: false, foreign_key: true
      t.string :rating, null: false, default: "no_basis"
      t.text :justification

      t.timestamps
    end
    add_index :assessment_ratings, [ :assessment_id, :competency_id ], unique: true, name: "index_assessment_ratings_on_assessment_competency"
  end
end
