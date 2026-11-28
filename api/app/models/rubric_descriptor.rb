class RubricDescriptor < ApplicationRecord
  belongs_to :competency
  belongs_to :level

  validates :behavior_text, presence: true
  validates :rubric_version, presence: true
  validates :level_id, uniqueness: { scope: [ :competency_id, :rubric_version ] }
end
