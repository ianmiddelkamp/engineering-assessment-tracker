class RubricExample < ApplicationRecord
  KINDS = %w[could_improve does_well].freeze

  belongs_to :competency

  validates :kind, inclusion: { in: KINDS }
  validates :body, presence: true
end
