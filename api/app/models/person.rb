class Person < ApplicationRecord
  belongs_to :current_level, class_name: "Level", inverse_of: :people
  has_many :evidences, dependent: :destroy
  has_many :notes, dependent: :destroy
  has_many :note_suggestions, dependent: :destroy
  has_many :assessments, dependent: :destroy
  has_many :person_aliases, dependent: :destroy
  has_many :analyze_response_events, dependent: :nullify
  has_many :analyze_response_person_links, dependent: :destroy
  has_one_attached :avatar

  validates :first_name, presence: true

  def name
    "#{first_name} #{last_name}".strip
  end
end
