class Api::V1::AssessmentRatingsController < Api::V1::BaseController
  before_action :set_assessment

  def index
    render json: @assessment.assessment_ratings.includes(:competency).map { |r| rating_json(r) }
  end

  def create
    rating = @assessment.assessment_ratings.create!(rating_params)
    render json: rating_json(rating), status: :created
  end

  def update
    rating = @assessment.assessment_ratings.find(params[:id])
    rating.update!(rating_params)
    render json: rating_json(rating)
  end

  private

  def set_assessment
    @assessment = Assessment.find(params[:assessment_id])
  end

  def rating_params
    params.require(:assessment_rating).permit(:competency_id, :rating, :justification)
  end

  def rating_json(rating)
    rating.as_json(only: %i[id assessment_id competency_id rating justification]).merge(
      competency_name: rating.competency.name
    )
  end
end
