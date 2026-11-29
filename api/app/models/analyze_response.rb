class AnalyzeResponse < ApplicationRecord
  has_many :analyze_response_events, dependent: :destroy
end
