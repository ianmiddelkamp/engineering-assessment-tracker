class NoteSuggestion < ApplicationRecord
  KINDS = %w[could_improve does_well neutral].freeze
  STATUSES = %w[pending accepted rejected].freeze

  belongs_to :evidence
  belongs_to :person
  belongs_to :competency, optional: true

  validates :body, presence: true
  validates :status, inclusion: { in: STATUSES }
  validates :kind, inclusion: { in: KINDS }, allow_nil: true

  scope :pending, -> { where(status: "pending") }

  def accept!(occurred_on: evidence.occurred_on)
    transaction do
      created_note = Note.create!(
        person: person,
        competency: competency,
        body: body,
        occurred_on: occurred_on
      )
      evidence.update!(note: created_note)
      update!(status: "accepted")
      created_note
    end
  end

  def reject!
    update!(status: "rejected")
  end
end
