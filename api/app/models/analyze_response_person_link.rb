class AnalyzeResponsePersonLink < ApplicationRecord
  belongs_to :analyze_response
  belongs_to :person
  belongs_to :person_alias, optional: true
  has_many :analyze_response_events, dependent: :nullify

  validates :source_name, presence: true, uniqueness: { scope: :analyze_response_id, case_sensitive: false }
  validates :link_type, inclusion: { in: %w[user alias] }

  before_destroy :unlink_events, prepend: true

  def destroy_and_unlink!
    self.class.transaction do
      alias_to_remove = person_alias if alias_created
      destroy!
      alias_to_remove&.destroy!
    end
  end

  private

  def unlink_events
    analyze_response_events.each do |event|
      event.update!(
        person_id: nil,
        person_name: event.original_person_name.presence || event.person_name,
        original_person_name: nil,
        person_alias_created: false,
        person_link_removed: true
      )
    end
  end
end
