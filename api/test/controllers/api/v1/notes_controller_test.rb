require "test_helper"

class Api::V1::NotesControllerTest < ActionDispatch::IntegrationTest
  setup do
    level = Level.create!(name: "SWE2", display_order: 2)
    @competency = Competency.create!(name: "Correctness", description: "desc", display_order: 1)
    @person = Person.create!(name: "Jane", current_level: level)
  end

  test "creating a note auto-creates an evidence record with the same body" do
    assert_difference [ "Note.count", "Evidence.count" ], 1 do
      post api_v1_person_notes_path(@person),
        params: { note: { competency_id: @competency.id, body: "Shipped a fix", occurred_on: "2026-03-10" } },
        as: :json
    end

    assert_response :created
    note = Note.last
    assert_equal note.evidence.raw_content, note.body
    assert_equal "manual", note.evidence.source_type
  end

  test "index returns notes ordered by occurred_on desc" do
    older = @person.notes.create!(body: "older", occurred_on: "2026-01-01")
    newer = @person.notes.create!(body: "newer", occurred_on: "2026-06-01")

    get api_v1_person_notes_path(@person)

    body = JSON.parse(response.body)
    assert_equal [ newer.id, older.id ], body.map { |n| n["id"] }
  end
end
