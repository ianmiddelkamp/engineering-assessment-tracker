class AnalyzeResponse < ApplicationRecord
  has_many :analyze_response_events, dependent: :destroy
  has_many :analyze_response_person_links, dependent: :destroy
end
