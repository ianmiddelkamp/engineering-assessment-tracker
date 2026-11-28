require "test_helper"

class NoteSuggestionTest < ActiveSupport::TestCase
  setup do
    @level = Level.create!(name: "SWE2", display_order: 2)
    @person = Person.create!(name: "Jane", current_level: @level)
    @competency = Competency.create!(name: "Correctness", description: "desc", display_order: 1)
    @evidence = Evidence.create!(
      person: @person, source_type: "github_pr", raw_content: "Nice fix", occurred_on: Date.new(2026, 3, 1)
    )
    @suggestion = NoteSuggestion.create!(
      evidence: @evidence, person: @person, competency: @competency,
      kind: "does_well", body: "Caught a bug before it shipped.", status: "pending"
    )
  end

  test "accept! creates a note carrying the same evidence and marks itself accepted" do
    note = @suggestion.accept!

    assert note.persisted?
    assert_includes note.evidences, @evidence.reload
    assert_equal @competency, note.competency
    assert_equal "accepted", @suggestion.reload.status
  end

  test "accept! defaults occurred_on to the evidence's occurred_on" do
    note = @suggestion.accept!

    assert_equal @evidence.occurred_on, note.occurred_on
  end

  test "reject! marks itself rejected without creating a note" do
    assert_no_difference "Note.count" do
      @suggestion.reject!
    end

    assert_equal "rejected", @suggestion.reload.status
  end
end
