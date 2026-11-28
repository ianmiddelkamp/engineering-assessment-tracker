class Evidence < ApplicationRecord
  # Known source types get a label/icon in the UI, but source_type isn't restricted to this list -
  # the rubric itself names all sorts of places evidence comes from (Jira tickets, TD review docs,
  # postmortems, SR&ED logs, ...) and locking the column down would just mean a migration every time
  # a new one comes up. Free text, not an enum.
  KNOWN_SOURCE_TYPES = %w[manual slack_huddle github_pr].freeze

  belongs_to :person
  belongs_to :note, optional: true
  has_many :note_suggestions, dependent: :destroy

  before_validation :normalize_source_ref

  validates :source_type, presence: true
  validates :occurred_on, presence: true
  validate :raw_content_or_source_ref_present

  private

  # A link typed without a scheme ("github.com/x/y/pull/1") would otherwise render as a broken
  # relative URL in the browser instead of an external link.
  def normalize_source_ref
    return if source_ref.blank?

    self.source_ref = "https://#{source_ref}" unless source_ref.match?(%r{\Ahttps?://}i)
  end

  def raw_content_or_source_ref_present
    return if raw_content.present? || source_ref.present?

    errors.add(:base, "needs either text or a link")
  end
end
