class CalibrationLabelGenerator
  def initialize
    @client = Anthropic::Client.new
  end

  def generate(note)
    generate_from_raw(
      body: note.body,
      competency: note.competency,
      polarity: note.value_rating == 5 ? "strong" : "weak",
      note_id: note.id,
      competency_id: note.competency_id
    )
  end

  def generate_from_raw(body:, competency:, polarity:, note_id: nil, competency_id: nil)
    competency_name = competency&.name || "this competency"
    competency_id ||= competency&.id

    response = @client.messages.create(
      model: "claude-haiku-5-5",
      max_tokens: 256,
      messages: [
        {
          role: "user",
          content: <<~TEXT
            A manager rated this note #{polarity} evidence for the competency "#{competency_name}".

            Write exactly one sentence (under 20 words) explaining why. No preamble, no alternatives, no word count check — just the sentence.

            Note: #{body}
          TEXT
        }
      ]
    )

    sentence = response.content.find { |b| b.type == :text }&.text&.strip&.lines&.first&.strip
    return unless sentence.present?

    attrs = { competency_id: competency_id, polarity: polarity, body: sentence }
    if note_id
      AiCalibrationExample.upsert(attrs.merge(note_id: note_id), unique_by: :note_id)
      AnalyzeResponseEvent.where(note_id: note_id).update_all(calibration_fired: true)
    else
      AiCalibrationExample.create!(attrs)
    end
  end
end
