class Api::V1::AnalyzeResponsePersonLinksController < Api::V1::BaseController
  def destroy
    link = AnalyzeResponsePersonLink.find(params[:id])
    unless link.link_type == "user"
      render json: { error: "This link was not created by a user." }, status: :unprocessable_entity
      return
    end

    link.destroy_and_unlink!
    head :no_content
  end
end
