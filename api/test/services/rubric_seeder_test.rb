require "test_helper"

class RubricSeederTest < ActiveSupport::TestCase
  setup do
    @html_path = Rails.root.join("test", "fixtures", "files", "sample_rubric.html")
  end

  test "seeds competencies, levels, descriptors and examples from the sheet" do
    RubricSeeder.new(html_path: @html_path).call

    assert_equal 1, Competency.count
    assert_equal 6, Level.count
    assert_equal 6, RubricDescriptor.count
    assert_equal 2, RubricExample.count

    competency = Competency.find_by!(name: "Correctness")
    assert_equal "Delivers a solution that's right when it ships.", competency.description

    could_improve = competency.rubric_examples.find_by!(kind: "could_improve")
    assert_equal "missed an edge case once.", could_improve.body

    does_well = competency.rubric_examples.find_by!(kind: "does_well")
    assert_equal "caught a bug before it shipped.", does_well.body

    swe3 = Level.find_by!(name: "SWE3")
    descriptor = RubricDescriptor.find_by!(competency: competency, level: swe3)
    assert_equal "Level 3 text", descriptor.behavior_text
  end

  test "is rerunnable without creating duplicates" do
    2.times { RubricSeeder.new(html_path: @html_path).call }

    assert_equal 1, Competency.count
    assert_equal 6, RubricDescriptor.count
  end
end
