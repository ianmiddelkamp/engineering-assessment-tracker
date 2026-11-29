class AddCalibrationFiredToAnalyzeResponseEvents < ActiveRecord::Migration[8.0]
  def change
    add_column :analyze_response_events, :calibration_fired, :boolean, default: false, null: false
  end
end
