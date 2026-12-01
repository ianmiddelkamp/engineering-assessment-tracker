class Note < ApplicationRecord
  belongs_to :person
  belongs_to :competency, optional: true
  has_many :evidences, dependent: :destroy
  has_many :analyze_response_events, dependent: :nullify

  validates :body, presence: true
  validates :occurred_on, presence: true
  validates :value_rating, numericality: { only_integer: true, greater_than_or_equal_to: 1, less_than_or_equal_to: 5 }, allow_nil: true

  after_save :sync_calibration_example, if: :saved_change_to_value_rating?

  scope :active, -> { where(archived: false) }
  scope :archived, -> { where(archived: true) }

  def archive!
    update!(archived: true)
  end

  def unarchive!
    update!(archived: false)
  end

  private

  def sync_calibration_example
    if [ 1, 5 ].include?(value_rating)
      GenerateCalibrationExampleJob.perform_later(id)
    else
      AiCalibrationExample.where(note_id: id).delete_all
      AnalyzeResponseEvent.where(note_id: id).update_all(calibration_fired: false)
    end
  end
end
