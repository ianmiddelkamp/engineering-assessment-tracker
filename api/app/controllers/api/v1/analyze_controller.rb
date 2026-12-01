class Api::V1::AnalyzeController < Api::V1::BaseController
  def create
    content = params.require(:content)
    source_ref = params[:source_ref].presence
    people = Person.includes(:person_aliases).order(:last_name, :first_name)
    competencies = Competency.order(:display_order)
    calibration_examples = select_calibration_examples

    result = ContentAnalyzer.new(people: people, competencies: competencies, calibration_examples: calibration_examples).analyze(content)

    if result.error
      render json: { error: result.error }, status: :unprocessable_entity
      return
    end

    aliases_by_name = PersonAlias.includes(:person).index_by { |a| a.name.downcase }
    known_names = people.index_by { |p| p.name.downcase }
    ar = nil
    event_records = nil
    AnalyzeResponse.transaction do
      ar = AnalyzeResponse.create!(input_content: content, source_ref: source_ref)
      links_by_alias_id = {}
      event_records = result.events.map do |e|
        matched_alias = e.matched_alias.present? ? aliases_by_name[e.matched_alias.downcase] : nil
        if !matched_alias && !known_names.key?(e.person_name.downcase)
          matched_alias = aliases_by_name[e.person_name.downcase]
        end
        link = if matched_alias
          links_by_alias_id[matched_alias.id] ||= ar.analyze_response_person_links.create!(
            person: matched_alias.person,
            person_alias: matched_alias,
            source_name: matched_alias.name,
            link_type: "alias"
          )
        end

        ar.analyze_response_events.create!(
          person_id: matched_alias&.person_id,
          analyze_response_person_link: link,
          person_name: matched_alias ? matched_alias.person.name : e.person_name,
          original_person_name: matched_alias&.name,
          competency_name: e.competency_name,
          event_summary: e.event_summary,
          suggested_note_body: e.suggested_note_body,
          evidence_excerpt: e.evidence_excerpt,
          occurred_on: e.occurred_on
        )
      end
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
