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
    assert_equal 1, note.evidences.count
    assert_equal note.evidences.first.raw_content, note.body
    assert_equal "manual", note.evidences.first.source_type
  end

  test "creating an AI note saves only its excerpt and source link as evidence" do
    assert_difference "Note.count", 1 do
      assert_difference "Evidence.count", 1 do
        post api_v1_person_notes_path(@person),
          params: {
            note: {
              competency_id: @competency.id,
              body: "Shipped a fix",
              occurred_on: "2026-03-10",
              value_rating: 4,
              evidence_excerpt: "I added coverage for the failing case.",
              evidence_source_ref: "https://example.com/meeting",
              evidence_only: true
            }
          },
          as: :json
      end
    end

    assert_response :created
    response_body = JSON.parse(response.body)
    assert_equal 4, response_body["value_rating"]
    assert_equal 1, response_body["evidences"].size
    assert_equal "I added coverage for the failing case.", response_body["evidences"].first["raw_content"]
    assert_equal "https://example.com/meeting", response_body["evidences"].first["source_ref"]
    assert_equal "link", response_body["evidences"].first["source_type"]
  end

  test "index returns notes ordered by occurred_on desc" do
    older = @person.notes.create!(body: "older", occurred_on: "2026-01-01")
    newer = @person.notes.create!(body: "newer", occurred_on: "2026-06-01")

    get api_v1_person_notes_path(@person)

    body = JSON.parse(response.body)
    assert_equal [ newer.id, older.id ], body.map { |n| n["id"] }
  end

  test "index hides archived notes unless include_archived is passed" do
    active = @person.notes.create!(body: "active", occurred_on: "2026-01-01")
    archived = @person.notes.create!(body: "archived", occurred_on: "2026-01-01", archived: true)

    get api_v1_person_notes_path(@person)
    ids = JSON.parse(response.body).map { |n| n["id"] }
    assert_includes ids, active.id
    assert_not_includes ids, archived.id

    get api_v1_person_notes_path(@person), params: { include_archived: true }
    ids = JSON.parse(response.body).map { |n| n["id"] }
    assert_includes ids, archived.id
  end

  test "update can edit the body and competency" do
    note = @person.notes.create!(body: "original", occurred_on: "2026-01-01")

    patch api_v1_note_path(note), params: { note: { body: "edited", competency_id: @competency.id } }, as: :json

    assert_response :success
    assert_equal "edited", note.reload.body
    assert_equal @competency, note.reload.competency
  end

  test "update can change the note value rating" do
    note = @person.notes.create!(body: "original", occurred_on: "2026-01-01", value_rating: 2)

    patch api_v1_note_path(note), params: { note: { value_rating: 5 } }, as: :json

    assert_response :success
    assert_equal 5, note.reload.value_rating
    assert_equal 5, JSON.parse(response.body)["value_rating"]
  end

  test "update rejects a note value rating outside the five star range" do
    note = @person.notes.create!(body: "original", occurred_on: "2026-01-01", value_rating: 2)

    patch api_v1_note_path(note), params: { note: { value_rating: 6 } }, as: :json

    assert_response :unprocessable_entity
    assert_equal 2, note.reload.value_rating
  end

  test "update can archive a note" do
    note = @person.notes.create!(body: "original", occurred_on: "2026-01-01")

    patch api_v1_note_path(note), params: { note: { archived: true } }, as: :json

    assert_response :success
    assert note.reload.archived
  end

  test "top-level index returns notes across every person, each with person_name" do
    other_level = Level.create!(name: "SWE3", display_order: 3)
    other_person = Person.create!(name: "Alex", current_level: other_level)
    mine = @person.notes.create!(body: "mine", occurred_on: "2026-01-01")
    theirs = other_person.notes.create!(body: "theirs", occurred_on: "2026-01-01")

    get api_v1_notes_path

    body = JSON.parse(response.body)
    ids_and_names = body.map { |n| [ n["id"], n["person_name"] ] }
    assert_includes ids_and_names, [ mine.id, "Jane" ]
    assert_includes ids_and_names, [ theirs.id, "Alex" ]
  end

  test "top-level index respects limit" do
    3.times { |i| @person.notes.create!(body: "note #{i}", occurred_on: "2026-01-01") }

    get api_v1_notes_path, params: { limit: 2 }

    assert_equal 2, JSON.parse(response.body).size
  end

  test "note response includes its evidence items" do
    note = @person.notes.create!(body: "original", occurred_on: "2026-01-01")
    note.evidences.create!(person: @person, raw_content: "original", source_type: "manual", occurred_on: note.occurred_on)

    get api_v1_note_path(note)

    evidences = JSON.parse(response.body)["evidences"]
    assert_equal 1, evidences.size
    assert_equal "original", evidences.first["raw_content"]
  end
end
