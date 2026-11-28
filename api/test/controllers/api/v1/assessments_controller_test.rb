require "test_helper"

class Api::V1::AssessmentsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @level = Level.create!(name: "SWE2", display_order: 2)
    3.times { |i| Competency.create!(name: "Competency #{i}", description: "desc", display_order: i) }
    @person = Person.create!(name: "Jane", current_level: @level)
  end

  test "create pre-populates a no_basis rating for every competency at the person's current level" do
    post api_v1_person_assessments_path(@person),
      params: { assessment: { assessor_kind: "self", period: "2026" } }, as: :json

    assert_response :created
    body = JSON.parse(response.body)
    assert_equal @level.id, body["level_id"]
    assert_equal Competency.count, body["ratings"].size
    assert body["ratings"].all? { |r| r["rating"] == "no_basis" }
  end

  test "create rejects a duplicate assessor_kind/period while the existing one is active" do
    post api_v1_person_assessments_path(@person),
      params: { assessment: { assessor_kind: "self", period: "2026" } }, as: :json
    assert_response :created

    post api_v1_person_assessments_path(@person),
      params: { assessment: { assessor_kind: "self", period: "2026" } }, as: :json

    assert_response :unprocessable_entity
  end

  test "index hides archived assessments unless include_archived is passed" do
    active = Assessment.create!(person: @person, level: @level, assessor_kind: "self", period: "2025")
    archived = Assessment.create!(person: @person, level: @level, assessor_kind: "manager", period: "2025")
    archived.archive!

    get api_v1_person_assessments_path(@person)
    ids = JSON.parse(response.body).map { |a| a["id"] }
    assert_includes ids, active.id
    assert_not_includes ids, archived.id

    get api_v1_person_assessments_path(@person), params: { include_archived: true }
    ids = JSON.parse(response.body).map { |a| a["id"] }
    assert_includes ids, archived.id
  end

  test "export renders markdown" do
    assessment = Assessment.create!(person: @person, level: @level, assessor_kind: "self", period: "2026")

    get export_api_v1_assessment_path(assessment)

    assert_response :success
    assert_includes response.body, "Self Assessment"
  end
end
