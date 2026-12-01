class PersonAlias < ApplicationRecord
  belongs_to :person
  has_many :analyze_response_person_links, dependent: :destroy

  validates :name, presence: true, uniqueness: { case_sensitive: false }

  before_validation { self.name = name.strip if name }
end
