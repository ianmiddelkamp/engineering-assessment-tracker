class GenerateCalibrationExampleJob < ApplicationJob
  queue_as :default

  def perform(note_id)
    note = Note.includes(:competency).find_by(id: note_id)
    return unless note
    return unless [ 1, 5 ].include?(note.value_rating)

    CalibrationLabelGenerator.new.generate(note)
  end
end
