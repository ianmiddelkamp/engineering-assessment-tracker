class Api::V1::LevelsController < Api::V1::BaseController
  def index
    render json: Level.all.as_json(only: %i[id name display_order])
  end
end
