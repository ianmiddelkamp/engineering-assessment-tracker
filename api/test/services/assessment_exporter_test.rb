require "test_helper"

class AssessmentExporterTest < ActiveSupport::TestCase
  setup do
    @level = Level.create!(name: "SWE2", display_order: 2)
    @competency = Competency.create!(name: "Correctness", description: "desc", display_order: 1)
  end

  test "self assessment title and looking-ahead section" do
    person = Person.create!(name: "Me", is_self: true, current_level: @level)
    assessment = Assessment.create!(
      person: person, level: @level, assessor_kind: "self", period: "2026",
      working_toward: "Getting better at AI tooling", need_support: "More code review time"
    )
    assessment.assessment_ratings.create!(competency: @competency, rating: "exceeding", justification: "Caught a bug.")

    markdown = AssessmentExporter.new(assessment).to_markdown

    assert_includes markdown, "# Me — Self Assessment (2026)"
    assert_includes markdown, "**Rating:** Exceeding"
    assert_includes markdown, "Caught a bug."
    assert_includes markdown, "## Looking ahead"
    assert_includes markdown, "Getting better at AI tooling"
  end

  test "manager-kind assessment title and no looking-ahead section when blank" do
    person = Person.create!(name: "Jane", current_level: @level)
    assessment = Assessment.create!(person: person, level: @level, assessor_kind: "manager", period: "2026")
    assessment.assessment_ratings.create!(competency: @competency, rating: "no_basis")

    markdown = AssessmentExporter.new(assessment).to_markdown

    assert_includes markdown, "# Assessment of Jane (2026)"
    assert_includes markdown, "_No example given._"
    assert_not_includes markdown, "## Looking ahead"
  end
end
