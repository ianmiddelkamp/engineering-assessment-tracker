require "test_helper"

class Api::V1::ActivityControllerTest < ActionDispatch::IntegrationTest
  setup do
    @level = Level.create!(name: "SWE2", display_order: 2)
    @person = Person.create!(name: "Jane", current_level: @level)
  end

  test "includes active notes and non-archived assessments" do
    note = @person.notes.create!(body: "did a thing", occurred_on: "2026-01-01")
    assessment = Assessment.create!(person: @person, level: @level, assessor_kind: "self", period: "2026")

    get api_v1_activity_path

    body = JSON.parse(response.body)
    types_and_ids = body.map { |e| [ e["type"], e["id"] ] }
    assert_includes types_and_ids, [ "note", note.id ]
    assert_includes types_and_ids, [ "assessment", assessment.id ]
  end

  test "excludes archived notes and archived assessments" do
    archived_note = @person.notes.create!(body: "old", occurred_on: "2026-01-01", archived: true)
    archived_assessment = Assessment.create!(person: @person, level: @level, assessor_kind: "self", period: "2025")
    archived_assessment.archive!

    get api_v1_activity_path

    body = JSON.parse(response.body)
    types_and_ids = body.map { |e| [ e["type"], e["id"] ] }
    assert_not_includes types_and_ids, [ "note", archived_note.id ]
    assert_not_includes types_and_ids, [ "assessment", archived_assessment.id ]
  end
end
