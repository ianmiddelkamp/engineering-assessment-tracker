class Api::V1::AnalyzeController < Api::V1::BaseController
  def create
    content = params.require(:content)
    source_ref = params[:source_ref].presence
    people = Person.order(:last_name, :first_name)
    competencies = Competency.order(:display_order)
    calibration_examples = select_calibration_examples

    result = ContentAnalyzer.new(people: people, competencies: competencies, calibration_examples: calibration_examples).analyze(content)

    if result.error
      render json: { error: result.error }, status: :unprocessable_entity
      return
    end

    ar = AnalyzeResponse.create!(input_content: content, source_ref: source_ref)
    event_records = result.events.map do |e|
      ar.analyze_response_events.create!(
        person_name: e.person_name,
        competency_name: e.competency_name,
        event_summary: e.event_summary,
        suggested_note_body: e.suggested_note_body,
        evidence_excerpt: e.evidence_excerpt,
        occurred_on: e.occurred_on
      )
    end

    events_json = result.events.each_with_index.map do |e, i|
      e.to_h.merge(analyze_response_event_id: event_records[i].id)
    end

    render json: {
      analyze_response_id: ar.id,
      events: events_json,
      suggested_people: result.suggested_people.map { |p| split_name(p.name) }
    }
  end

  private

  def select_calibration_examples
    rows = AiCalibrationExample.includes(:competency).order(created_at: :desc).limit(50)
    by_competency = rows.group_by(&:competency_id)
    paired = []
    unpaired = []
    by_competency.each_value do |group|
      strong = group.find { |e| e.polarity == "strong" }
      weak   = group.find { |e| e.polarity == "weak" }
      if strong && weak
        paired.push(strong, weak)
      else
        unpaired.push(*[ strong, weak ].compact)
      end
    end
    (paired + unpaired).first(10)
  end
end
