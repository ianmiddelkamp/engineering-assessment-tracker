class Evidence < ApplicationRecord
  # Known source types get a label/icon in the UI, but source_type isn't restricted to this list -
  # the rubric itself names all sorts of places evidence comes from (Jira tickets, TD review docs,
  # postmortems, SR&ED logs, ...) and locking the column down would just mean a migration every time
  # a new one comes up. Free text, not an enum.
  KNOWN_SOURCE_TYPES = %w[manual slack_huddle github_pr].freeze

  belongs_to :person
  has_many :notes, dependent: :nullify
  has_many :note_suggestions, dependent: :destroy

  validates :source_type, presence: true
  validates :raw_content, presence: true
  validates :occurred_on, presence: true
end
