# Home page activity feed: recent notes and recent assessment activity, merged by recency.
# Not a persisted event log - just the two things people actually do in this app, read fresh
# each time, newest first.
class Api::V1::ActivityController < Api::V1::BaseController
  LIMIT = 20

  def show
    note_events = Note.active.includes(person: { avatar_attachment: :blob }, competency: nil).order(created_at: :desc).limit(LIMIT).map do |note|
      {
        type: "note",
        id: note.id,
        person_id: note.person_id,
        person_name: note.person.name,
        person_avatar_url: avatar_url_for(note.person),
        competency_name: note.competency&.name,
        body: note.body,
        occurred_on: note.occurred_on,
        at: note.created_at
      }
    end

    assessment_events = Assessment.not_archived.includes(person: { avatar_attachment: :blob }).order(created_at: :desc).limit(LIMIT).map do |assessment|
      {
        type: "assessment",
        id: assessment.id,
        person_id: assessment.person_id,
        person_name: assessment.person.name,
        person_avatar_url: avatar_url_for(assessment.person),
        assessor_kind: assessment.assessor_kind,
        period: assessment.period,
        status: assessment.status,
        at: assessment.status == "final" ? assessment.updated_at : assessment.created_at
      }
    end

    analyze_events = AnalyzeResponse.order(created_at: :desc).limit(LIMIT).map do |ar|
      {
        type: "analyze_response",
        id: ar.id,
        source_ref: ar.source_ref,
        at: ar.created_at
      }
    end

    events = (note_events + assessment_events + analyze_events).sort_by { |e| -e[:at].to_f }.first(LIMIT)
    render json: events
  end
end
