Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    namespace :v1 do
      resources :competencies, only: [ :index, :show ]
      resources :levels, only: [ :index ]

      resources :people do
        resources :notes, only: [ :index, :create ], controller: "notes"
        resources :note_suggestions, only: [ :index ]
        resources :assessments, only: [ :index, :create ]
        resources :person_aliases, only: [ :destroy ], controller: "person_aliases"
      end

      resources :notes, only: [ :index, :show, :update, :destroy ] do
        resources :evidences, only: [ :create ]
      end
      resources :evidences, only: [ :destroy ]
      resources :note_suggestions, only: [ :show, :update, :destroy ] # :create arrives with the AI extraction feature

      resources :assessments, only: [ :show, :update, :destroy ] do
        resources :ratings, only: [ :index, :create, :update ], controller: "assessment_ratings"
        member do
          get :export
        end
      end

      resource :activity, only: [ :show ], controller: "activity"
      resource :analyze, only: [ :create ], controller: "analyze"
      resource :calibrate, only: [ :create ], controller: "calibrate"
      resources :analyze_responses, only: [ :index, :show ]
      resources :analyze_response_events, only: [ :update ] do
        member do
          patch :link_person
          patch :unlink_person
        end
      end
      resources :analyze_response_person_links, only: [ :destroy ]
    end
  end
end
