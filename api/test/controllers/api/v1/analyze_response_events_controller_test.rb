require "test_helper"

class Api::V1::AnalyzeResponseEventsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @level = Level.create!(name: "Link Test #{SecureRandom.hex(4)}", display_order: 2)
    @person = Person.create!(first_name: "Jane", last_name: "Doe", current_level: @level)
    @response_record = AnalyzeResponse.create!(input_content: "A pull request review")
    @first_event = create_event("@janed")
    @second_event = create_event("@JANED")
  end

  test "links matching events and saves the name as an alias when requested" do
    patch "/api/v1/analyze_response_events/#{@first_event.id}/link_person",
      params: { person_id: @person.id, add_as_alias: true }

    assert_response :success
    assert_equal [ @person.id, @person.id ], @response_record.analyze_response_events.order(:id).pluck(:person_id)
    assert_equal [ "Jane Doe", "Jane Doe" ], @response_record.analyze_response_events.order(:id).pluck(:person_name)
    assert_equal [ "@janed" ], @person.person_aliases.pluck(:name)
    link = @response_record.analyze_response_person_links.sole
    assert_equal "user", link.link_type
    assert_equal [ link.id, link.id ], @response_record.analyze_response_events.order(:id).pluck(:analyze_response_person_link_id)
    assert_equal [ "@janed", "@JANED" ], @response_record.analyze_response_events.order(:id).pluck(:original_person_name)
    assert @response_record.analyze_response_events.all?(&:person_alias_created?)

    get "/api/v1/analyze_responses/#{@response_record.id}"
    response_data = JSON.parse(response.body)
    linked_events = response_data["events"]
    assert_equal [ "@janed", "@JANED" ], linked_events.map { |event| event["original_person_name"] }
    assert linked_events.all? { |event| event["person_alias_created"] }
    assert_equal "user", response_data["person_links"].sole["link_type"]

    patch "/api/v1/analyze_response_events/#{@first_event.id}/unlink_person"

    assert_response :no_content
    assert_empty @response_record.analyze_response_person_links.reload
    assert_equal [ nil, nil ], @response_record.analyze_response_events.order(:id).pluck(:person_id)
    assert_equal [ "@janed", "@JANED" ], @response_record.analyze_response_events.order(:id).pluck(:person_name)
    assert_empty @person.person_aliases.reload

    get "/api/v1/analyze_responses/#{@response_record.id}"
    assert_equal [ nil, nil ], JSON.parse(response.body)["events"].map { |event| event["person_id"] }
  end

  test "does not link events when the alias belongs to another person" do
    other_person = Person.create!(first_name: "John", last_name: "Smith", current_level: @level)
    other_person.person_aliases.create!(name: "@janed")

    patch "/api/v1/analyze_response_events/#{@first_event.id}/link_person",
      params: { person_id: @person.id, add_as_alias: true }

    assert_response :unprocessable_entity
    assert_nil @first_event.reload.person_id
  end

  test "does not mark automatic name matches as user-created links" do
    known_name_event = create_event("Jane Doe")

    get "/api/v1/analyze_responses/#{@response_record.id}"

    known_name = JSON.parse(response.body)["events"].find { |event| event["id"] == known_name_event.id }
    assert_equal @person.id, known_name["person_id"]
    assert_equal false, known_name["person_linked_by_user"]
  end

  test "reuses a case-insensitive alias already owned by the selected person" do
    @person.person_aliases.create!(name: "@JANED")

    patch "/api/v1/analyze_response_events/#{@first_event.id}/link_person",
      params: { person_id: @person.id, add_as_alias: true }

    assert_response :success
    assert_equal 1, @person.person_aliases.count
    assert_equal @person.id, @first_event.reload.person_id

    patch "/api/v1/analyze_response_events/#{@first_event.id}/unlink_person"

    assert_response :no_content
    assert_equal [ "@JANED" ], @person.person_aliases.pluck(:name)
    assert_equal "@janed", @first_event.reload.person_name
    assert @first_event.person_link_removed?
    get "/api/v1/analyze_responses/#{@response_record.id}"
    assert_nil JSON.parse(response.body)["events"].find { |event| event["id"] == @first_event.id }["person_id"]
  end

  test "deleting an alias automatically unlinks its response links and events" do
    person_alias = @person.person_aliases.create!(name: "@janed")
    link = @response_record.analyze_response_person_links.create!(
      person: @person,
      person_alias: person_alias,
      source_name: person_alias.name,
      link_type: "alias"
    )
    @first_event.update!(
      analyze_response_person_link: link,
      person: @person,
      person_name: @person.name,
      original_person_name: person_alias.name
    )

    person_alias.destroy!

    assert_empty @response_record.analyze_response_person_links.reload
    assert_nil @first_event.reload.analyze_response_person_link_id
    assert_nil @first_event.person_id
    assert_equal "@janed", @first_event.person_name
    assert @first_event.person_link_removed?
  end

  private

  def create_event(name)
    @response_record.analyze_response_events.create!(
      person_name: name,
      competency_name: "Ownership",
      event_summary: "Resolved a review issue",
      suggested_note_body: "Resolved a review issue."
    )
  end
end
