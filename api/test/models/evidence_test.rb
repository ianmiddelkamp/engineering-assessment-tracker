require "test_helper"

class EvidenceTest < ActiveSupport::TestCase
  setup do
    level = Level.create!(name: "SWE2", display_order: 2)
    @person = Person.create!(name: "Jane", current_level: level)
  end

  test "valid with only raw_content" do
    evidence = Evidence.new(person: @person, raw_content: "They said this", source_type: "text", occurred_on: Date.new(2026, 1, 1))
    assert evidence.valid?
  end

  test "valid with only a source_ref" do
    evidence = Evidence.new(person: @person, source_ref: "https://example.com", source_type: "link", occurred_on: Date.new(2026, 1, 1))
    assert evidence.valid?
  end

  test "invalid with neither raw_content nor source_ref" do
    evidence = Evidence.new(person: @person, source_type: "text", occurred_on: Date.new(2026, 1, 1))
    assert_not evidence.valid?
    assert_includes evidence.errors[:base], "needs either text or a link"
  end

  test "prepends https to a schemeless source_ref" do
    evidence = Evidence.new(person: @person, source_ref: "github.com/x/y", source_type: "link", occurred_on: Date.new(2026, 1, 1))
    evidence.valid?
    assert_equal "https://github.com/x/y", evidence.source_ref
  end

  test "leaves an already-schemed source_ref alone" do
    evidence = Evidence.new(person: @person, source_ref: "http://example.com", source_type: "link", occurred_on: Date.new(2026, 1, 1))
    evidence.valid?
    assert_equal "http://example.com", evidence.source_ref
  end
end
