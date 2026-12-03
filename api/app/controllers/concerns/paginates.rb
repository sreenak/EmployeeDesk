# Offset pagination. At 10k rows and 25–100 per page this is simple and fast;
# keyset pagination would be the next step for much larger tables.
module Paginates
  DEFAULT_PER_PAGE = 25
  MAX_PER_PAGE = 100

  private

  def paginate(scope)
    per_page = params.fetch(:per_page, DEFAULT_PER_PAGE).to_i.clamp(1, MAX_PER_PAGE)
    total = scope.count
    total_pages = [(total.to_f / per_page).ceil, 1].max
    page = params.fetch(:page, 1).to_i.clamp(1, total_pages)
    records = scope.limit(per_page).offset((page - 1) * per_page)
    [records, { page: page, per_page: per_page, total: total, total_pages: total_pages }]
  end
end
