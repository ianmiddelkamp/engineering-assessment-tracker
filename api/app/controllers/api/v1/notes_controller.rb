class Api::V1::NotesController < Api::V1::BaseController
  before_action :set_note, only: %i[show update destroy]

  def index
    notes = params[:person_id] ? Person.find(params[:person_id]).notes : Note.all
    notes = notes.order(occurred_on: :desc, created_at: :desc)
    notes = notes.active unless ActiveModel::Type::Boolean.new.cast(params[:include_archived])
    notes = notes.limit(params[:limit]) if params[:limit].present?
    render json: notes.includes(:person, :evidences).map { |n| note_json(n) }
  end

  def create
    person = Person.find(params[:person_id])
    note = nil

    ActiveRecord::Base.transaction do
      attributes = note_params.to_h
      evidence_excerpt = attributes.delete("evidence_excerpt")
      evidence_source_ref = attributes.delete("evidence_source_ref")
      evidence_only = ActiveModel::Type::Boolean.new.cast(attributes.delete("evidence_only"))
      note = person.notes.create!(attributes)
      if params[:analyze_response_event_id].present?
        AnalyzeResponseEvent.where(id: params[:analyze_response_event_id])
          .update_all(note_id: note.id, value_rating: note.value_rating)
      end
      unless evidence_only
        note.evidences.create!(
          person: person,
          source_type: "manual",
          raw_content: note.body,
          occurred_on: note.occurred_on
        )
      end
      if evidence_excerpt.present? || evidence_source_ref.present?
        note.evidences.create!(
          person: person,
          source_type: evidence_source_ref.present? ? "link" : "text",
          raw_content: evidence_excerpt.presence,
          source_ref: evidence_source_ref.presence,
          occurred_on: note.occurred_on
        )
      end
    end

    render json: note_json(note), status: :created
  end

  def show
    render json: note_json(@note)
  end

  def update
    @note.update!(note_params)
    render json: note_json(@note)
  end

  def destroy
    @note.destroy!
    head :no_content
  end

  private

  def set_note
    @note = Note.find(params[:id])
  end

  def note_params
    params.require(:note).permit(
      :competency_id, :body, :occurred_on, :archived, :value_rating,
      :evidence_excerpt, :evidence_source_ref, :evidence_only
    )
  end

  def note_json(note)
    note.as_json(only: %i[id person_id competency_id body occurred_on archived value_rating created_at]).merge(
      competency_name: note.competency&.name,
      person_name: note.person.name,
      evidences: note.evidences.map { |e| EvidenceSerializer.call(e) }
    )
  end
end
