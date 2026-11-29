class MakeNoteIdOptionalInAiCalibrationExamples < ActiveRecord::Migration[8.0]
  def change
    remove_index :ai_calibration_examples, :note_id
    change_column_null :ai_calibration_examples, :note_id, true
    add_index :ai_calibration_examples, :note_id
  end
end
