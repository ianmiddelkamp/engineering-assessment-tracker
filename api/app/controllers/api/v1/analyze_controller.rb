class Api::V1::AnalyzeController < Api::V1::BaseController
  def create
    content = params.require(:content)
    people = Person.order(:name)
    competencies = Competency.order(:display_order)
    calibration_examples = select_calibration_examples

    result = ContentAnalyzer.new(people: people, competencies: competencies, calibration_examples: calibration_examples).analyze(content)

    if result.error
      render json: { error: result.error }, status: :unprocessable_entity
    else
      render json: { events: result.events.map(&:to_h), suggested_people: result.suggested_people.map(&:to_h) }
    end
  end

  private

  def select_calibration_examples
    rows = AiCalibrationExample.includes(:competency).order(created_at: :desc).limit(50)
    by_competency = rows.group_by(&:competency_id)
    paired = []
    unpaired = []
    by_competency.each_value do |group|
      strong = group.find { |e| e.polarity == "strong" }
      weak   = group.find { |e| e.polarity == "weak" }
      if strong && weak
        paired.push(strong, weak)
      else
        unpaired.push(*[ strong, weak ].compact)
      end
    end
    (paired + unpaired).first(10)
  end
end
