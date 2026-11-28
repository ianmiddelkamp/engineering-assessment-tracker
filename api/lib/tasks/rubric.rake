namespace :rubric do
  desc "Load the rubric YAML (rubric.local.yml if present, else sample_rubric.yml) and upsert competencies, levels, rubric_descriptors, rubric_examples"
  task seed: :environment do
    RubricSeeder.new.call
  end
end
