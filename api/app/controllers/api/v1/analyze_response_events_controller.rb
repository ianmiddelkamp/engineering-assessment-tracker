class Api::V1::AnalyzeResponseEventsController < Api::V1::BaseController
  def link_person
    event = AnalyzeResponseEvent.find(params[:id])
    person = Person.find(params.require(:person_id))
    source_name = event.original_person_name.presence || event.person_name
    alias_name = ActiveModel::Type::Boolean.new.cast(params[:add_as_alias]) ? source_name : nil
    alias_created = false
    person_alias = nil
    link = nil

    AnalyzeResponseEvent.transaction do
      if alias_name.present?
        existing_alias = PersonAlias.where("LOWER(name) = ?", alias_name.downcase).first
        if existing_alias && existing_alias.person_id != person.id
          existing_alias.errors.add(:name, "is already assigned to another person")
          raise ActiveRecord::RecordInvalid, existing_alias
        end
        unless existing_alias
          existing_alias = person.person_aliases.create!(name: alias_name)
          alias_created = true
        end
        person_alias = existing_alias
      end
      person_alias ||= PersonAlias.where(person_id: person.id)
        .where("LOWER(name) = ?", source_name.downcase)
        .first
      link = event.analyze_response.analyze_response_person_links
        .where("LOWER(source_name) = ?", source_name.downcase)
        .first_or_initialize
      link.update!(
        person: person,
        person_alias: person_alias,
        source_name: source_name,
        link_type: "user",
        alias_created: alias_created
      )
      matching_events = event.analyze_response.analyze_response_events
        .where("LOWER(person_name) = ?", event.person_name.downcase)
      matching_events.each do |matching_event|
        matching_event.update!(
          analyze_response_person_link: link,
          person_id: person.id,
          person_name: person.name,
          original_person_name: matching_event.original_person_name.presence || matching_event.person_name,
          person_alias_created: alias_created,
          person_link_removed: false
        )
      end
    end

    render json: { person_link: person_link_json(link) }
  end

  def unlink_person
    event = AnalyzeResponseEvent.find(params[:id])
    link = event.analyze_response_person_link
    unless link
      source_name = event.original_person_name.presence || event.person_name
      link = event.analyze_response.analyze_response_person_links.find_by(
        person_id: event.person_id,
        source_name: source_name
      )
    end
    unless link&.link_type == "user"
      render json: { error: "This event has no removable user-created link." }, status: :unprocessable_entity
      return
    end

    link.destroy_and_unlink!
    head :no_content
  end

  def update
    event = AnalyzeResponseEvent.find(params[:id])
    event.update!(value_rating: params[:value_rating])
    head :ok
  end

  private

  def person_link_json(link)
    {
      id: link.id,
      source_name: link.source_name,
      person_id: link.person_id,
      person_name: link.person.name,
      person_avatar_url: avatar_url_for(link.person),
      link_type: link.link_type,
      alias_created: link.alias_created,
      original_person_name: link.source_name
    }
  end
end
