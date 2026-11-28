class Api::V1::AssessmentsController < Api::V1::BaseController
  before_action :set_assessment, only: %i[show update destroy export]

  def index
    assessments = Person.find(params[:person_id]).assessments.order(period: :desc, created_at: :desc)
    assessments = assessments.not_archived unless ActiveModel::Type::Boolean.new.cast(params[:include_archived])
    render json: assessments.map { |a| assessment_json(a) }
  end

  def create
    person = Person.find(params[:person_id])
    assessment = nil

    ActiveRecord::Base.transaction do
      assessment = person.assessments.create!(create_params.merge(level: person.current_level))
      Competency.all.each do |competency|
        assessment.assessment_ratings.create!(competency: competency, rating: "no_basis")
      end
    end

    render json: assessment_json(assessment), status: :created
  end

  def show
    render json: assessment_json(@assessment)
  end

  def update
    @assessment.update!(update_params)
    render json: assessment_json(@assessment)
  end

  def destroy
    @assessment.destroy!
    head :no_content
  end

  def export
    render plain: AssessmentExporter.new(@assessment).to_markdown
  end

  private

  def set_assessment
    @assessment = Assessment.find(params[:id])
  end

  def create_params
    params.require(:assessment).permit(:assessor_kind, :period)
  end

  def update_params
    params.require(:assessment).permit(:status, :working_toward, :need_support, :submitted_at)
  end

  def assessment_json(assessment)
    assessment.as_json(only: %i[id person_id level_id assessor_kind period status working_toward need_support submitted_at created_at]).merge(
      level_name: assessment.level.name,
      ratings: assessment.assessment_ratings.includes(:competency).map { |r| rating_json(r) }
    )
  end

  def rating_json(rating)
    rating.as_json(only: %i[id assessment_id competency_id rating justification]).merge(
      competency_name: rating.competency.name
    )
  end
end
