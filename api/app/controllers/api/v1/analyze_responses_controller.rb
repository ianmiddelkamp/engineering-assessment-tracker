class Api::V1::AnalyzeResponsesController < Api::V1::BaseController
  def index
    responses = AnalyzeResponse.order(created_at: :desc).limit(50)
    counts = AnalyzeResponseEvent
      .where(analyze_response_id: responses.map(&:id))
      .group(:analyze_response_id)
      .pluck(:analyze_response_id, Arel.sql("COUNT(*), COUNT(note_id)"))
      .to_h { |id, total, saved| [ id, { total: total, saved: saved } ] }

    render json: responses.map { |r|
      {
        id: r.id,
        source_ref: r.source_ref,
        created_at: r.created_at,
        event_count: counts.dig(r.id, :total) || 0,
        saved_count: counts.dig(r.id, :saved) || 0
      }
    }
  end

  def show
    response = AnalyzeResponse.find(params[:id])
    events = response.analyze_response_events.includes(:person, :analyze_response_person_link).order(:id)
    links = response.analyze_response_person_links.includes(:person).order(:id)
    links_by_source_name = links.index_by { |link| link.source_name.downcase }

    person_names = events.map(&:person_name).uniq
    people_by_name = Person.where("LOWER(first_name || ' ' || last_name) IN (?)", person_names.map(&:downcase))
                           .index_by { |p| p.name.downcase }
    aliases_by_name = PersonAlias.includes(:person)
                                 .where("LOWER(name) IN (?)", person_names.map(&:downcase))
                                 .index_by { |a| a.name.downcase }

    render json: {
      id: response.id,
      source_ref: response.source_ref,
      created_at: response.created_at,
      input_content: response.input_content,
      person_links: links.map { |link|
        {
          id: link.id,
          source_name: link.source_name,
          person_id: link.person_id,
          person_name: link.person.name,
          person_avatar_url: avatar_url_for(link.person),
          link_type: link.link_type,
          alias_created: link.alias_created
        }
      },
      events: events.map { |e|
        person = e.person
        unless person || e.person_link_removed
          person = people_by_name[e.person_name.downcase] || aliases_by_name[e.person_name.downcase]&.person
        end
        link = e.analyze_response_person_link || links_by_source_name[e.original_person_name&.downcase]
        {
          id: e.id,
          person_id: person&.id,
          person_linked_by_user: link ? link.link_type == "user" : e.person_id.present?,
          person_name: e.person_name,
          person_link_removed: e.person_link_removed,
          person_avatar_url: person ? avatar_url_for(person) : nil,
          person_name_parts: person ? { first_name: person.first_name, last_name: person.last_name } : split_name(e.person_name),
          original_person_name: e.original_person_name,
          person_alias_created: e.person_alias_created,
          competency_name: e.competency_name,
          event_summary: e.event_summary,
          suggested_note_body: e.suggested_note_body,
          evidence_excerpt: e.evidence_excerpt,
          occurred_on: e.occurred_on,
          note_id: e.note_id,
          value_rating: e.value_rating,
          calibration_fired: e.calibration_fired
        }
      }
    }
  end
end
