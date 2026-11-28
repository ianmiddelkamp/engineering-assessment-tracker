class Assessment < ApplicationRecord
  ASSESSOR_KINDS = %w[self manager].freeze
  STATUSES = %w[draft final].freeze

  belongs_to :person
  belongs_to :level
  has_many :assessment_ratings, dependent: :destroy

  validates :assessor_kind, inclusion: { in: ASSESSOR_KINDS }
  validates :status, inclusion: { in: STATUSES }
  validates :period, presence: true
  validates :assessor_kind, uniqueness: { scope: [ :person_id, :period ] }

  scope :final, -> { where(status: "final") }
end
