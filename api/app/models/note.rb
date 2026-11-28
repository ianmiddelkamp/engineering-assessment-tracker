class Note < ApplicationRecord
  belongs_to :person
  belongs_to :competency, optional: true
  belongs_to :evidence, optional: true

  validates :body, presence: true
  validates :occurred_on, presence: true
end
