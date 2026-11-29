class Api::V1::CalibrateController < Api::V1::BaseController
  def create
    body = params.require(:body)
    competency_name = params.require(:competency_name)
    polarity = params.require(:polarity)

    raise ArgumentError, "polarity must be strong or weak" unless %w[strong weak].include?(polarity)

    competency = Competency.find_by("LOWER(name) = LOWER(?)", competency_name)

    CalibrationLabelGenerator.new.generate_from_raw(
      body: body,
      competency: competency,
      polarity: polarity
    )

    if params[:analyze_response_event_id].present?
      AnalyzeResponseEvent.where(id: params[:analyze_response_event_id])
        .update_all(calibration_fired: true, value_rating: polarity == "strong" ? 5 : 1)
    end

    head :ok
  rescue ArgumentError => e
    render json: { error: e.message }, status: :unprocessable_entity
  rescue => e
    render json: { error: e.message }, status: :internal_server_error
  end
end
