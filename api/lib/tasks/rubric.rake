require "nokogiri"

namespace :rubric do
  desc "Parse knowledge_base/Rubric/Rubric.html and upsert competencies, levels, rubric_descriptors, rubric_examples"
  task seed: :environment do
    RubricSeeder.new.call
  end
end
