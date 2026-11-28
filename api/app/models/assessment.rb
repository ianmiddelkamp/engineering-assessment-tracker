class Assessment < ApplicationRecord
  ASSESSOR_KINDS = %w[self manager].freeze
  STATUSES = %w[draft final archived].freeze

  belongs_to :person
  belongs_to :level
  has_many :assessment_ratings, dependent: :destroy

  validates :assessor_kind, inclusion: { in: ASSESSOR_KINDS }
  validates :status, inclusion: { in: STATUSES }
  validates :period, presence: true
  validates :assessor_kind,
    uniqueness: { scope: [ :person_id, :period ], conditions: -> { where.not(status: "archived") } }

  scope :final, -> { where(status: "final") }
  scope :archived, -> { where(status: "archived") }
  scope :not_archived, -> { where.not(status: "archived") }

  def archive!
    update!(status: "archived")
  end
end
