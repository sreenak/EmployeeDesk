Rails.application.routes.draw do
  get "up" => proc { [200, { "content-type" => "text/plain" }, ["ok"]] }

  namespace :api do
    resources :employees, only: %i[index show create update destroy]
    resource :meta, only: :show, controller: :meta
  end
end
