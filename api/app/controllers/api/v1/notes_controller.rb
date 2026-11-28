class Api::V1::NotesController < Api::V1::BaseController
  before_action :set_note, only: %i[show update destroy]

  def index
    notes = params[:person_id] ? Person.find(params[:person_id]).notes : Note.all
    notes = notes.order(occurred_on: :desc, created_at: :desc)
    notes = notes.active unless ActiveModel::Type::Boolean.new.cast(params[:include_archived])
    notes = notes.limit(params[:limit]) if params[:limit].present?
    render json: notes.includes(:person).map { |n| note_json(n) }
  end

  def create
    person = Person.find(params[:person_id])
    note = nil

    ActiveRecord::Base.transaction do
      evidence = Evidence.create!(
        person: person,
        source_type: "manual",
        raw_content: note_params[:body],
        occurred_on: note_params[:occurred_on]
      )
      note = person.notes.create!(note_params.merge(evidence: evidence))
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
    params.require(:note).permit(:competency_id, :body, :occurred_on, :archived)
  end

  def note_json(note)
    note.as_json(only: %i[id person_id competency_id evidence_id body occurred_on archived created_at]).merge(
      competency_name: note.competency&.name,
      person_name: note.person.name
    )
  end
end
