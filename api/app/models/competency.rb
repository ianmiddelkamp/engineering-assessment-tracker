class Competency < ApplicationRecord
  has_many :rubric_descriptors, dependent: :destroy
  has_many :rubric_examples, dependent: :destroy
  has_many :notes, dependent: :nullify
  has_many :note_suggestions, dependent: :nullify
  has_many :assessment_ratings, dependent: :destroy

  validates :name, presence: true, uniqueness: true
  validates :description, presence: true

  default_scope { order(:display_order) }
end
