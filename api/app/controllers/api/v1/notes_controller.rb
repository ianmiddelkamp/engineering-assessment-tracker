class Api::V1::NotesController < Api::V1::BaseController
  before_action :set_note, only: %i[show update destroy]

  def index
    notes = Person.find(params[:person_id]).notes.order(occurred_on: :desc)
    render json: notes.map { |n| note_json(n) }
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
    params.require(:note).permit(:competency_id, :body, :occurred_on)
  end

  def note_json(note)
    note.as_json(only: %i[id person_id competency_id evidence_id body occurred_on created_at]).merge(
      competency_name: note.competency&.name
    )
  end
end
