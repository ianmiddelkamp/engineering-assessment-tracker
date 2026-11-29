class AnalyzeResponseEvent < ApplicationRecord
  belongs_to :analyze_response
  belongs_to :note, optional: true
end
