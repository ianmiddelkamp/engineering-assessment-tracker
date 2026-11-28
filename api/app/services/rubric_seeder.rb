# Loads a rubric YAML file (shape: rubric_version, levels: [{name, display_order}],
# competencies: [{name, description, display_order, examples: {could_improve, does_well},
# descriptors: {LEVEL_NAME => text}}]) and upserts competencies, levels, rubric_descriptors and
# rubric_examples. Rerunnable: safe to call again after the rubric changes.
#
# Prefers knowledge_base/Rubric/rubric.local.yml (gitignored - the real, non-public rubric) and
# falls back to the generic sample_rubric.yml committed to the repo, so a fresh clone still has
# something to seed from.
class RubricSeeder
  def initialize(yaml_path: default_yaml_path)
    @yaml_path = yaml_path
  end

  def call
    data = YAML.load_file(@yaml_path)
    rubric_version = data["rubric_version"] || 1
    levels_by_name = seed_levels(data.fetch("levels"))

    data.fetch("competencies").each_with_index do |competency_data, index|
      competency = seed_competency(competency_data, index)
      seed_examples(competency, competency_data["examples"] || {})
      seed_descriptors(competency, competency_data["descriptors"] || {}, levels_by_name, rubric_version)
    end
  end

  private

  def default_yaml_path
    [
      "/knowledge_base/Rubric/rubric.local.yml",
      Rails.root.join("..", "knowledge_base", "Rubric", "rubric.local.yml").to_s,
      "/knowledge_base/Rubric/sample_rubric.yml",
      Rails.root.join("..", "knowledge_base", "Rubric", "sample_rubric.yml").to_s
    ].find { |path| File.exist?(path) }
  end

  def seed_levels(levels_data)
    levels_data.each_with_object({}) do |level_data, by_name|
      level = Level.find_or_initialize_by(name: level_data.fetch("name"))
      level.display_order = level_data.fetch("display_order")
      level.save!
      by_name[level.name] = level
    end
  end

  def seed_competency(competency_data, index)
    competency = Competency.find_or_initialize_by(name: competency_data.fetch("name"))
    competency.description = competency_data.fetch("description")
    competency.display_order = competency_data["display_order"] || index + 1
    competency.save!
    competency
  end

  def seed_examples(competency, examples_data)
    %w[could_improve does_well].each do |kind|
      body = examples_data[kind]
      next if body.blank?

      example = competency.rubric_examples.find_or_initialize_by(kind: kind)
      example.body = body
      example.save!
    end
  end

  def seed_descriptors(competency, descriptors_data, levels_by_name, rubric_version)
    descriptors_data.each do |level_name, behavior_text|
      next if behavior_text.blank?

      level = levels_by_name.fetch(level_name)
      descriptor = RubricDescriptor.find_or_initialize_by(
        competency: competency, level: level, rubric_version: rubric_version
      )
      descriptor.behavior_text = behavior_text
      descriptor.save!
    end
  end
end
