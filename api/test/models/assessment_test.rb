require "test_helper"

class AssessmentTest < ActiveSupport::TestCase
  setup do
    @level = Level.create!(name: "SWE2", display_order: 2)
    @person = Person.create!(name: "Jane", current_level: @level)
  end

  test "rejects a duplicate assessor_kind/period while the existing one is active" do
    Assessment.create!(person: @person, level: @level, assessor_kind: "self", period: "2026")
    dup = Assessment.new(person: @person, level: @level, assessor_kind: "self", period: "2026")

    assert_not dup.valid?
    assert_includes dup.errors[:assessor_kind], "has already been taken"
  end

  test "allows a new assessment for the same period once the old one is archived" do
    original = Assessment.create!(person: @person, level: @level, assessor_kind: "self", period: "2026")
    original.archive!
    fresh = Assessment.new(person: @person, level: @level, assessor_kind: "self", period: "2026")

    assert fresh.valid?
  end

  test "archive! sets status to archived" do
    assessment = Assessment.create!(person: @person, level: @level, assessor_kind: "self", period: "2026")
    assessment.archive!

    assert_equal "archived", assessment.reload.status
  end

  test "not_archived scope excludes archived assessments" do
    active = Assessment.create!(person: @person, level: @level, assessor_kind: "self", period: "2026")
    archived = Assessment.create!(person: @person, level: @level, assessor_kind: "manager", period: "2026")
    archived.archive!

    assert_includes Assessment.not_archived, active
    assert_not_includes Assessment.not_archived, archived
  end

  test "rejects an invalid status" do
    assessment = Assessment.new(person: @person, level: @level, assessor_kind: "self", period: "2026", status: "bogus")

    assert_not assessment.valid?
    assert_includes assessment.errors[:status], "is not included in the list"
  end
end
