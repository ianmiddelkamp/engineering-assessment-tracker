class ContentAnalyzer
  Result = Data.define(:events, :suggested_people, :error)
  Event = Data.define(:person_name, :matched_alias, :competency_name, :event_summary, :suggested_note_body, :evidence_excerpt, :occurred_on)
  SuggestedPerson = Data.define(:name)

  def initialize(people:, competencies:, calibration_examples: [])
    @people = people
    @competencies = competencies
    @calibration_examples = calibration_examples
    @client = Anthropic::Client.new
  end

  def analyze(content)
    response = @client.messages.create(
      model: "claude-opus-5-5",
      max_tokens: 8192,
      system: system_prompt,
      messages: [ { role: "user", content: content } ]
    )

    if response.stop_reason.to_s == "max_tokens"
      return Result.new(
        events: [],
        suggested_people: [],
        error: "Claude's response was cut off before it could finish formatting the events. Try analyzing a shorter section of content."
      )
    end

    text = text_from_response(response)
    json_text = text.strip.gsub(/\A```[a-z]*\n?/, "").gsub(/\n?```\z/, "")
    parsed = JSON.parse(json_text)
    fallback_date = source_date(content)&.iso8601
    events = (parsed["events"] || []).map do |e|
      Event.new(
        person_name: e["person_name"] || "",
        matched_alias: e["matched_alias"].presence || "",
        competency_name: e["competency_name"] || "",
        event_summary: e["event_summary"] || "",
        suggested_note_body: e["suggested_note_body"] || "",
        evidence_excerpt: e["evidence_excerpt"] || "",
        occurred_on: e["occurred_on"].presence || fallback_date || ""
      )
    end
    suggested_people = (parsed["suggested_people"] || []).map do |p|
      SuggestedPerson.new(name: p["name"] || "")
    end.reject { |p| p.name.blank? }
    Result.new(events: events, suggested_people: suggested_people, error: nil)
  rescue JSON::ParserError => e
    Result.new(
      events: [],
      suggested_people: [],
      error: "Claude returned an incomplete or invalid response (#{e.message}). Try analyzing a shorter section of content."
    )
  rescue => e
    Result.new(events: [], suggested_people: [], error: e.message)
  end

  private

  def text_from_response(response)
    response.content&.find { |block| block.type == :text }&.text || ""
  end

  def source_date(content)
    header = content.lines.first(5).join(" ")[0, 1500]
    if (match = header.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/))
      return Date.new(match[1].to_i, match[2].to_i, match[3].to_i)
    end

    month_names = (Date::MONTHNAMES.compact + Date::ABBR_MONTHNAMES.compact).uniq
    month_pattern = month_names.map { |name| Regexp.escape(name) }.join("|")
    match = header.match(/\b(#{month_pattern})\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?\b/i)
    return unless match

    month = Date::MONTHNAMES.compact.index { |name| name.casecmp?(match[1]) } ||
      Date::ABBR_MONTHNAMES.compact.index { |name| name.casecmp?(match[1]) }
    Date.new(match[3]&.to_i || Date.current.year, month + 1, match[2].to_i)
  rescue Date::Error
    nil
  end

  def calibration_section
    return "" if @calibration_examples.empty?

    lines = @calibration_examples.map do |ex|
      icon = ex.polarity == "strong" ? "✓ STRONG" : "✗ WEAK"
      "#{icon} (#{ex.competency.name}): \"#{ex.body}\""
    end

    <<~SECTION
      Calibration examples — these show the quality bar for this team:
      #{lines.join("\n")}

    SECTION
  end

  def system_prompt
    people_list = @people.map do |person|
      aliases = person.person_aliases.map(&:name)
      suffix = aliases.any? ? " (also known as: #{aliases.join(', ')})" : ""
      "- #{person.name}#{suffix}"
    end.join("\n")
    competency_list = @competencies.map { |c| "- **#{c.name}**: #{c.description}" }.join("\n")

    <<~PROMPT
      You are helping a manager capture competency evidence for performance reviews.

      Known people on the team:
      #{people_list}

      Competencies to look for:
      #{competency_list}

      #{calibration_section}The user will give you raw content — Slack threads, meeting notes, PR descriptions, emails, 1:1 notes, etc.

      Your job: find concrete, observable events that demonstrate a competency. For each one:

      1. **Who it's about** — match to the closest person in the known people list above, including their aliases. People may appear by first name, nickname, @handle, or initials. Use your best judgment.
         - If the person clearly matches someone in the list, use their exact name from the list.
         - If you matched them using an alias, put the exact alias from the list in `matched_alias`; otherwise use an empty string.
         - If the person appears in the content but is NOT in the known list, still capture the event using their name as it appears in the content, and add them to `suggested_people`.
         - If you cannot attribute the event to any specific person, skip it.
      2. **Which competency** — pick the best match from the list. Use the exact name.
      3. **A short headline** (5–8 words) naming the competency behaviour — e.g. "Clarified conflicting spec requirements" or "Unblocked team on deploy issue". No subject, no full sentence.
      4. **A suggested note body** — 1–3 sentences, concrete and factual, written as a note a manager would keep. Do not speculate beyond what the content says.
      5. **An evidence excerpt** — quote a contiguous passage from the source that supports the event, with enough surrounding text to make the context clear. Usually include 1–3 adjacent sentences or up to 3 consecutive chat messages (roughly 40–120 words when available). Preserve speaker names/handles, timestamps, and line breaks exactly as written. Never paraphrase, correct, invent, or combine non-adjacent source text; prefer a shorter exact passage over irrelevant padding. If no useful excerpt exists, use an empty string.
      6. **A date** for when the event occurred, in ISO format YYYY-MM-DD. Check the content header, meeting date, message timestamps, and surrounding context. For transcript-style input, use the transcript date for events with timestamps. If the year is omitted, use #{Date.current.year}. Never use the analysis date or today's date unless the source itself says the event happened today. Use an empty string only if no source date can be determined.

      Be generous in finding events — if something looks like it could demonstrate a competency, include it. The user will decide what to keep.

      Return ONLY valid JSON, no prose before or after:
      {
        "events": [
          {
            "person_name": "exact canonical name from the known list, or name as it appears in content for unknown people",
            "matched_alias": "exact alias used to identify a known person, or empty string",
            "competency_name": "exact competency name",
            "event_summary": "short headline, 5–8 words, no subject",
            "suggested_note_body": "concrete note text",
            "evidence_excerpt": "contiguous, verbatim source passage with helpful context",
            "occurred_on": "YYYY-MM-DD or empty string"
          }
        ],
        "suggested_people": [
          { "name": "name as it appears in the content" }
        ]
      }

      If truly no competency events can be found, return { "events": [], "suggested_people": [] }.
    PROMPT
  end
end
