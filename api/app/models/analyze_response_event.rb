class AnalyzeResponseEvent < ApplicationRecord
  belongs_to :analyze_response
  belongs_to :analyze_response_person_link, optional: true
  belongs_to :person, optional: true
  belongs_to :note, optional: true
end
