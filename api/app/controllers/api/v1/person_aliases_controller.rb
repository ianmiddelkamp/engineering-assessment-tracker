class Api::V1::PersonAliasesController < Api::V1::BaseController
  def destroy
    person = Person.find(params[:person_id])
    person_alias = person.person_aliases.find(params[:id])

    person_alias.destroy!

    head :no_content
  end
end
