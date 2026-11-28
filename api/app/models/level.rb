class Level < ApplicationRecord
  has_many :rubric_descriptors, dependent: :destroy
  has_many :people, foreign_key: :current_level_id, inverse_of: :current_level
  has_many :assessments

  validates :name, presence: true, uniqueness: true

  default_scope { order(:display_order) }
end
