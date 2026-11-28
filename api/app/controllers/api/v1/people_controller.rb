class Api::V1::PeopleController < Api::V1::BaseController
  before_action :set_person, only: %i[show update destroy]

  def index
    render json: Person.all.order(:name).map { |p| person_json(p) }
  end

  def show
    render json: person_json(@person)
  end

  def create
    person = Person.new(person_params)
    person.save!
    render json: person_json(person), status: :created
  end

  def update
    @person.update!(person_params)
    render json: person_json(@person)
  end

  def destroy
    @person.destroy!
    head :no_content
  end

  private

  def set_person
    @person = Person.find(params[:id])
  end

  def person_params
    params.require(:person).permit(:name, :current_level_id, :title, :active, :is_self, :avatar)
  end

  def person_json(person)
    person.as_json(only: %i[id name is_self current_level_id title active]).merge(
      current_level_name: person.current_level.name,
      avatar_url: avatar_url_for(person)
    )
  end

  def avatar_url_for(person)
    return nil unless person.avatar.attached?

    Rails.application.routes.url_helpers.rails_blob_path(person.avatar, only_path: true)
  end
end
