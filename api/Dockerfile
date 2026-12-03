# Rails API, production image.  docker build -t employeedesk-api ./api
FROM ruby:3.3-slim AS build
RUN apt-get update -qq \
 && apt-get install -y --no-install-recommends build-essential libpq-dev libyaml-dev git \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV BUNDLE_WITHOUT="development:test" BUNDLE_PATH=/usr/local/bundle
COPY Gemfile Gemfile.lock* ./
RUN bundle install && rm -rf /usr/local/bundle/cache
COPY . .

FROM ruby:3.3-slim
RUN apt-get update -qq \
 && apt-get install -y --no-install-recommends libpq5 libyaml-0-2 \
 && rm -rf /var/lib/apt/lists/* \
 && useradd --create-home --uid 1000 rails
WORKDIR /app
ENV RAILS_ENV=production BUNDLE_WITHOUT="development:test" BUNDLE_PATH=/usr/local/bundle PORT=3001
COPY --from=build /usr/local/bundle /usr/local/bundle
COPY --from=build --chown=rails:rails /app /app
RUN mkdir -p tmp/pids log && chown -R rails:rails tmp log
USER rails
EXPOSE 3001
HEALTHCHECK --interval=10s --timeout=3s --start-period=40s --retries=6 \
  CMD ruby -rnet/http -e 'exit Net::HTTP.get_response(URI("http://localhost:#{ENV.fetch("PORT", 3001)}/up")).is_a?(Net::HTTPSuccess) ? 0 : 1'
ENTRYPOINT ["bin/docker-entrypoint"]
CMD ["sh", "-c", "bin/rails server -b 0.0.0.0 -p ${PORT:-3001}"]
