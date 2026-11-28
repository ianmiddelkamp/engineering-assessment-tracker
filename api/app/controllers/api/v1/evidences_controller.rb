# Manages the extra evidence items (text snippets or links) a note can carry, beyond the one
# auto-created from the note's own body on creation. Nested create under a note; flat destroy.
class Api::V1::EvidencesController < Api::V1::BaseController
  def create
    note = Note.find(params[:note_id])
    evidence = note.evidences.create!(evidence_params.merge(person: note.person))
    render json: EvidenceSerializer.call(evidence), status: :created
  end

  def destroy
    Evidence.find(params[:id]).destroy!
    head :no_content
  end

  private

  def evidence_params
    params.require(:evidence).permit(:raw_content, :source_ref, :source_type, :occurred_on).tap do |p|
      p[:source_type] ||= p[:source_ref].present? ? "link" : "text"
      p[:occurred_on] ||= Note.find(params[:note_id]).occurred_on
    end
  end
end
