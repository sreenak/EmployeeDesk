Rails.application.routes.draw do
  get "up" => proc { [200, { "content-type" => "text/plain" }, ["ok"]] }

  namespace :api do
    resource :session, only: %i[create show destroy]
    resources :employees, only: %i[index show create update destroy]
    resource :meta, only: :show, controller: :meta

    scope :insights, controller: :insights, as: :insights do
      get :overview
      get "countries/:code", action: :country, as: :country
      get :roles, action: :role
      get :pay_review
    end
  end
end
