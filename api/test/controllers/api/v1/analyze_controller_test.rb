require "test_helper"

class Api::V1::AnalyzeControllerTest < ActionDispatch::IntegrationTest
  test "creates a response link when an event is recognized through an alias" do
    level = Level.create!(name: "Alias Analysis #{SecureRandom.hex(4)}", display_order: 2)
    person = Person.create!(first_name: "Jane", last_name: "Doe", current_level: level)
    person_alias = person.person_aliases.create!(name: "@janed")
    event = ContentAnalyzer::Event.new(
      person_name: person.name,
      matched_alias: person_alias.name,
      competency_name: "Ownership",
      event_summary: "Resolved a review issue",
      suggested_note_body: "Resolved a review issue.",
      evidence_excerpt: "",
      occurred_on: ""
    )
    result = ContentAnalyzer::Result.new(events: [ event ], suggested_people: [], error: nil)
    analyzer = Object.new
    analyzer.define_singleton_method(:analyze) { |_content| result }

    ContentAnalyzer.define_singleton_method(:new) { |**_options| analyzer }
    begin
      post "/api/v1/analyze", params: { content: "A review transcript" }
    ensure
      ContentAnalyzer.singleton_class.remove_method(:new)
    end

    assert_response :success
    response_id = JSON.parse(response.body)["analyze_response_id"]
    link = AnalyzeResponse.find(response_id).analyze_response_person_links.sole
    stored_event = AnalyzeResponse.find(response_id).analyze_response_events.sole
    assert_equal "alias", link.link_type
    assert_equal person_alias.id, link.person_alias_id
    assert_equal person.id, stored_event.person_id
    assert_equal link.id, stored_event.analyze_response_person_link_id

    get "/api/v1/analyze_responses/#{response_id}"

    response_link = JSON.parse(response.body)["person_links"].sole
    assert_equal "alias", response_link["link_type"]
    assert_equal false, JSON.parse(response.body)["events"].sole["person_linked_by_user"]
  end
end
