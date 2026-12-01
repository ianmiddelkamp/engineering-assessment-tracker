require "test_helper"

class ContentAnalyzerTest < ActiveSupport::TestCase
  test "includes aliases with known people in the analysis prompt" do
    person_alias = Struct.new(:name).new("@janed")
    person = Struct.new(:name, :person_aliases).new("Jane Doe", [ person_alias ])
    analyzer = ContentAnalyzer.new(people: [ person ], competencies: [])

    assert_includes analyzer.send(:system_prompt), "Jane Doe (also known as: @janed)"
  end

  test "reads text from Anthropic response model objects" do
    text_block = Struct.new(:type, :text).new(:text, '{"events":[{"person_name":"Jane","competency_name":"Ownership","event_summary":"Resolved an issue.","suggested_note_body":"Jane resolved an issue.","evidence_excerpt":"I fixed the issue.","occurred_on":"2026-11-28"}]}')
    response = Struct.new(:content).new([ text_block ])

    text = ContentAnalyzer.new(people: [], competencies: []).send(:text_from_response, response)

    assert_includes text, '"person_name":"Jane"'
  end

  test "uses the transcript date when the model omits an event date" do
    text_block = Struct.new(:type, :text).new(
      :text,
      '{"events":[{"person_name":"Jane","competency_name":"Ownership","event_summary":"Resolved an issue.","suggested_note_body":"Jane resolved an issue.","evidence_excerpt":"I fixed the issue."}]}'
    )
    response = Struct.new(:content, :stop_reason).new([ text_block ], :end_turn)
    messages = Object.new
    messages.define_singleton_method(:create) do |**params|
      raise "Expected larger output limit" unless params[:max_tokens] == 8192
      response
    end

    analyzer = ContentAnalyzer.new(people: [], competencies: [])
    analyzer.instance_variable_set(:@client, Struct.new(:messages).new(messages))

    result = analyzer.analyze("Transcript of huddle on Nov 26 from 11:15 AM to 12:46 PM\n@Jane [11:20]: Hello")

    assert_nil result.error
    assert_equal Date.new(Date.current.year, 11, 26).iso8601, result.events.first.occurred_on
  end

  test "parses the alias used to recognize a known person" do
    text_block = Struct.new(:type, :text).new(
      :text,
      '{"events":[{"person_name":"Jane Doe","matched_alias":"@janed","competency_name":"Ownership","event_summary":"Resolved an issue.","suggested_note_body":"Jane resolved an issue."}]}'
    )
    response = Struct.new(:content, :stop_reason).new([ text_block ], :end_turn)
    messages = Object.new
    messages.define_singleton_method(:create) { |**_params| response }
    analyzer = ContentAnalyzer.new(people: [], competencies: [])
    analyzer.instance_variable_set(:@client, Struct.new(:messages).new(messages))

    result = analyzer.analyze("A transcript")

    assert_nil result.error
    assert_equal "@janed", result.events.first.matched_alias
  end

  test "returns a clear error when Claude reaches the output token limit" do
    response = Struct.new(:content, :stop_reason).new([], :max_tokens)
    messages = Object.new
    messages.define_singleton_method(:create) { |**_params| response }
    analyzer = ContentAnalyzer.new(people: [], competencies: [])
    analyzer.instance_variable_set(:@client, Struct.new(:messages).new(messages))

    result = analyzer.analyze("A long transcript")

    assert_empty result.events
    assert_includes result.error, "response was cut off"
    assert_includes result.error, "shorter section"
  end

  test "returns actionable guidance for malformed JSON responses" do
    text_block = Struct.new(:type, :text).new(:text, '{"events":[')
    response = Struct.new(:content, :stop_reason).new([ text_block ], :end_turn)
    messages = Object.new
    messages.define_singleton_method(:create) { |**_params| response }
    analyzer = ContentAnalyzer.new(people: [], competencies: [])
    analyzer.instance_variable_set(:@client, Struct.new(:messages).new(messages))

    result = analyzer.analyze("A transcript")

    assert_empty result.events
    assert_includes result.error, "incomplete or invalid response"
    assert_includes result.error, "shorter section"
  end
end
