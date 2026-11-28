require "test_helper"

class Api::V1::EvidencesControllerTest < ActionDispatch::IntegrationTest
  setup do
    level = Level.create!(name: "SWE2", display_order: 2)
    @person = Person.create!(name: "Jane", current_level: level)
    @note = @person.notes.create!(body: "original", occurred_on: "2026-01-01")
  end

  test "create adds a text evidence item to the note" do
    assert_difference "@note.evidences.count", 1 do
      post api_v1_note_evidences_path(@note), params: { evidence: { raw_content: "They said this in the retro" } }, as: :json
    end

    assert_response :created
    body = JSON.parse(response.body)
    assert_equal "text", body["source_type"]
    assert_equal @note.occurred_on.to_s, body["occurred_on"]
  end

  test "create infers source_type link when a source_ref is given" do
    post api_v1_note_evidences_path(@note),
      params: { evidence: { raw_content: "PR comment", source_ref: "https://github.com/x/y/pull/1" } }, as: :json

    assert_response :created
    assert_equal "link", JSON.parse(response.body)["source_type"]
  end

  test "create allows a link-only evidence item with no text" do
    post api_v1_note_evidences_path(@note), params: { evidence: { source_ref: "github.com/x/y/pull/1" } }, as: :json

    assert_response :created
    assert_nil JSON.parse(response.body)["raw_content"]
  end

  test "create normalizes a schemeless link to https so it isn't a broken relative URL" do
    post api_v1_note_evidences_path(@note), params: { evidence: { source_ref: "github.com/x/y/pull/1" } }, as: :json

    assert_equal "https://github.com/x/y/pull/1", JSON.parse(response.body)["source_ref"]
  end

  test "create rejects an evidence item with neither text nor a link" do
    post api_v1_note_evidences_path(@note), params: { evidence: {} }, as: :json

    assert_response :unprocessable_entity
  end

  test "destroy removes the evidence item without touching the note" do
    evidence = @note.evidences.create!(person: @person, raw_content: "extra", source_type: "text", occurred_on: @note.occurred_on)

    assert_difference "Evidence.count", -1 do
      delete api_v1_evidence_path(evidence)
    end

    assert_response :no_content
    assert @note.reload.persisted?
  end
end
