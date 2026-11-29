class Api::V1::BaseController < ApplicationController
  rescue_from ActiveRecord::RecordNotFound, with: :render_not_found
  rescue_from ActiveRecord::RecordInvalid, with: :render_unprocessable
  rescue_from ActionController::ParameterMissing, with: :render_unprocessable

  private

  def render_not_found(error)
    render json: { error: error.message }, status: :not_found
  end

  def render_unprocessable(error)
    message = error.respond_to?(:record) && error.record ? error.record.errors.full_messages : error.message
    render json: { error: message }, status: :unprocessable_entity
  end

  def split_name(full_name)
    parts = full_name.strip.split(/\s+/, 2)
    { first_name: parts[0] || '', last_name: parts[1] || '' }
  end

  def avatar_url_for(person)
    if person.avatar.attached?
      Rails.application.routes.url_helpers.rails_blob_path(person.avatar, only_path: true)
    else
      person.avatar_url.presence
    end
  end
end
