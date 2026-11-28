class Api::V1::CompetenciesController < Api::V1::BaseController
  def index
    render json: Competency.all.map { |c| competency_json(c) }
  end

  def show
    render json: competency_json(Competency.find(params[:id]))
  end

  private

  def competency_json(competency)
    competency.as_json(only: %i[id name description display_order]).merge(
      rubric_examples: competency.rubric_examples.map { |e| e.as_json(only: %i[id kind body]) },
      rubric_descriptors: competency.rubric_descriptors.includes(:level).map do |d|
        d.as_json(only: %i[id level_id behavior_text rubric_version]).merge(level_name: d.level.name)
      end
    )
  end
end
