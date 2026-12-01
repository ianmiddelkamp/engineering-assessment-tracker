class Api::V1::PeopleController < Api::V1::BaseController
  before_action :set_person, only: %i[show update destroy]

  def index
    render json: Person.includes(:person_aliases).order(:last_name, :first_name).map { |p| person_json(p) }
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
    @person = Person.includes(:person_aliases).find(params[:id])
  end

  def person_params
    params.require(:person).permit(:first_name, :last_name, :current_level_id, :title, :active, :is_self, :avatar, :avatar_url)
  end

  def person_json(person)
    person.as_json(only: %i[id first_name last_name is_self current_level_id title active]).merge(
      name: person.name,
      aliases: person.person_aliases.sort_by(&:name).map { |a| { id: a.id, name: a.name } },
      current_level_name: person.current_level.name,
      avatar_url: avatar_url_for(person)
    )
  end

end
