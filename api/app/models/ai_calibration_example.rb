class AiCalibrationExample < ApplicationRecord
  POLARITIES = %w[strong weak].freeze

  belongs_to :note, optional: true
  belongs_to :competency, optional: true

  validates :polarity, inclusion: { in: POLARITIES }
  validates :body, presence: true
  validates :note_id, uniqueness: true, allow_nil: true
end
