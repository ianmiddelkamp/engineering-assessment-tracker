class Api::V1::NoteSuggestionsController < Api::V1::BaseController
  before_action :set_note_suggestion, only: %i[show update destroy]

  def index
    suggestions = Person.find(params[:person_id]).note_suggestions.pending.order(created_at: :desc)
    render json: suggestions.map { |s| suggestion_json(s) }
  end

  def show
    render json: suggestion_json(@note_suggestion)
  end

  def update
    case params.require(:note_suggestion)[:status]
    when "accepted"
      @note_suggestion.accept!
    when "rejected"
      @note_suggestion.reject!
    else
      @note_suggestion.update!(update_params)
    end
    render json: suggestion_json(@note_suggestion.reload)
  end

  def destroy
    @note_suggestion.destroy!
    head :no_content
  end

  private

  def set_note_suggestion
    @note_suggestion = NoteSuggestion.find(params[:id])
  end

  def update_params
    params.require(:note_suggestion).permit(:competency_id, :kind, :body)
  end

  def suggestion_json(suggestion)
    suggestion.as_json(only: %i[id evidence_id person_id competency_id kind body status created_at]).merge(
      competency_name: suggestion.competency&.name,
      evidence_source_type: suggestion.evidence.source_type,
      evidence_source_ref: suggestion.evidence.source_ref
    )
  end
end
