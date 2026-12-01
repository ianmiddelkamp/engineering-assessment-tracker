require "test_helper"

class Api::V1::PersonAliasesControllerTest < ActionDispatch::IntegrationTest
  setup do
    level = Level.create!(name: "Alias Test #{SecureRandom.hex(4)}", display_order: 2)
    @person = Person.create!(first_name: "Jane", last_name: "Doe", current_level: level)
    @alias = @person.person_aliases.create!(name: "@janed")
  end

  test "deletes an alias and returns aliases from person detail" do
    response_record = AnalyzeResponse.create!(input_content: "Review")
    linked_event = response_record.analyze_response_events.create!(
      person_name: @person.name,
      competency_name: "Ownership",
      event_summary: "Resolved a review issue",
      suggested_note_body: "Resolved a review issue."
    )
    link = response_record.analyze_response_person_links.create!(
      person: @person,
      person_alias: @alias,
      source_name: @alias.name,
      link_type: "user",
      alias_created: true
    )
    linked_event.update!(
      analyze_response_person_link: link,
      person: @person,
      person_name: @person.name,
      original_person_name: @alias.name,
      person_alias_created: true
    )

    get "/api/v1/people/#{@person.id}"

    assert_response :success
    assert_equal [ { "id" => @alias.id, "name" => "@janed" } ], JSON.parse(response.body)["aliases"]

    delete "/api/v1/people/#{@person.id}/person_aliases/#{@alias.id}"

    assert_response :no_content
    assert_empty @person.person_aliases.reload
    assert_empty response_record.analyze_response_person_links.reload
    assert_nil linked_event.reload.person_id
    assert_nil linked_event.analyze_response_person_link_id
    assert_equal "@janed", linked_event.person_name
    assert linked_event.person_link_removed?
  end
end
