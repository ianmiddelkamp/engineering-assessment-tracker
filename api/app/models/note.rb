class Note < ApplicationRecord
  belongs_to :person
  belongs_to :competency, optional: true
  has_many :evidences, dependent: :destroy

  validates :body, presence: true
  validates :occurred_on, presence: true
  validates :value_rating, numericality: { only_integer: true, greater_than_or_equal_to: 1, less_than_or_equal_to: 5 }, allow_nil: true

  scope :active, -> { where(archived: false) }
  scope :archived, -> { where(archived: true) }

  def archive!
    update!(archived: true)
  end

  def unarchive!
    update!(archived: false)
  end
end
