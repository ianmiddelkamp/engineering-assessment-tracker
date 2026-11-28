class Api::V1::AnalyzeController < Api::V1::BaseController
  def create
    content = params.require(:content)
    people = Person.order(:name)
    competencies = Competency.order(:display_order)

    result = ContentAnalyzer.new(people: people, competencies: competencies).analyze(content)

    if result.error
      render json: { error: result.error }, status: :unprocessable_entity
    else
      render json: { events: result.events.map(&:to_h) }
    end
  end
end
