class CreateAiCalibrationExamples < ActiveRecord::Migration[8.0]
  def change
    create_table :ai_calibration_examples do |t|
      t.references :note, null: false, foreign_key: true, index: { unique: true }
      t.references :competency, null: false, foreign_key: true
      t.string :polarity, null: false
      t.string :body, null: false

      t.timestamps
    end

    add_check_constraint :ai_calibration_examples, "polarity IN ('strong', 'weak')", name: "ai_calibration_examples_polarity_check"
    add_index :ai_calibration_examples, [ :polarity, :created_at ]
  end
end
