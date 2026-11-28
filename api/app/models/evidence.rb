class Evidence < ApplicationRecord
  SOURCE_TYPES = %w[manual slack_huddle github_pr other].freeze

  belongs_to :person
  has_many :notes, dependent: :nullify
  has_many :note_suggestions, dependent: :destroy

  validates :source_type, inclusion: { in: SOURCE_TYPES }
  validates :raw_content, presence: true
  validates :occurred_on, presence: true
end
