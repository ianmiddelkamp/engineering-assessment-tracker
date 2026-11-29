class Api::V1::AnalyzeResponseEventsController < Api::V1::BaseController
  def update
    event = AnalyzeResponseEvent.find(params[:id])
    event.update!(value_rating: params[:value_rating])
    head :ok
  end
end
