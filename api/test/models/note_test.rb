require "test_helper"

class NoteTest < ActiveSupport::TestCase
  setup do
    level = Level.create!(name: "SWE2", display_order: 2)
    @person = Person.create!(first_name: "Jane", last_name: "", current_level: level)
  end

  test "archive! sets archived to true" do
    note = @person.notes.create!(body: "did a thing", occurred_on: Date.new(2026, 3, 1))
    note.archive!

    assert note.reload.archived
  end

  test "unarchive! sets archived back to false" do
    note = @person.notes.create!(body: "did a thing", occurred_on: Date.new(2026, 3, 1), archived: true)
    note.unarchive!

    assert_not note.reload.archived
  end

  test "active scope excludes archived notes" do
    active = @person.notes.create!(body: "active", occurred_on: Date.new(2026, 3, 1))
    archived = @person.notes.create!(body: "archived", occurred_on: Date.new(2026, 3, 1), archived: true)

    assert_includes Note.active, active
    assert_not_includes Note.active, archived
  end

  test "destroying a note detaches its analysis events" do
    note = @person.notes.create!(body: "note linked to analysis", occurred_on: Date.new(2026, 3, 1))
    analysis = AnalyzeResponse.create!(input_content: "analysis")
    event = analysis.analyze_response_events.create!(
      note: note,
      person: @person,
      person_name: @person.name,
      competency_name: "Correctness",
      event_summary: "Resolved a defect",
      suggested_note_body: "Resolved a defect."
    )

    note.destroy!

    assert_nil event.reload.note_id
    assert AnalyzeResponse.exists?(analysis.id)
  end
end
