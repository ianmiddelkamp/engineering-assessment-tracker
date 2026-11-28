class AddNoteToEvidences < ActiveRecord::Migration[8.1]
  def up
    add_reference :evidences, :note, null: true, foreign_key: true

    # Backfill from the old notes.evidence_id (one evidence per note) before it's dropped.
    execute <<~SQL
      UPDATE evidences
      SET note_id = notes.id
      FROM notes
      WHERE notes.evidence_id = evidences.id
    SQL
  end

  def down
    remove_reference :evidences, :note, foreign_key: true
  end
end
