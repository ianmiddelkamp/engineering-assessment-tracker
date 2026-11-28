class AssessmentRating < ApplicationRecord
  RATINGS = %w[no_basis approaching meeting exceeding].freeze

  belongs_to :assessment
  belongs_to :competency

  validates :rating, inclusion: { in: RATINGS }
  validates :competency_id, uniqueness: { scope: :assessment_id }
end
