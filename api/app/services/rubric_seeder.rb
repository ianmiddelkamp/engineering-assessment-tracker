# Parses knowledge_base/Rubric/Rubric.html (a Google Sheets export: Competency, Description,
# Examples, SWE1-SWE5, SEC2 columns) and upserts competencies, levels, rubric_descriptors and
# rubric_examples. Rerunnable: safe to call again after the rubric sheet changes.
class RubricSeeder
  LEVEL_COLUMNS = %w[SWE1 SWE2 SWE3 SWE4 SWE5 SEC2].freeze
  RUBRIC_VERSION = 1

  def initialize(html_path: default_html_path)
    @html_path = html_path
  end

  def call
    doc = Nokogiri::HTML(File.read(@html_path))
    rows = doc.css("table tbody tr")
    header_cells = cell_texts(rows[0])
    raise "Unexpected rubric header: #{header_cells.inspect}" unless header_cells.first(3) == [ "Competency", "Description", "Examples" ]

    levels_by_name = seed_levels
    data_rows = rows[1..].map { |row| cell_texts(row) }.select { |cells| cells[0].present? }

    data_rows.each_with_index do |cells, index|
      competency = seed_competency(cells, index)
      seed_examples(competency, cells[2])
      seed_descriptors(competency, cells, levels_by_name)
    end
  end

  private

  def default_html_path
    docker_path = "/knowledge_base/Rubric/Rubric.html"
    return docker_path if File.exist?(docker_path)

    Rails.root.join("..", "knowledge_base", "Rubric", "Rubric.html")
  end

  def cell_texts(row)
    row.css("td").map do |td|
      td.children.each { |n| n.replace("\n") if n.name == "br" }
      td.text.strip
    end
  end

  def seed_levels
    LEVEL_COLUMNS.each_with_index.to_h do |name, index|
      level = Level.find_or_initialize_by(name: name)
      level.display_order = index + 1
      level.save!
      [ name, level ]
    end
  end

  def seed_competency(cells, index)
    name, description, = cells
    competency = Competency.find_or_initialize_by(name: name)
    competency.description = description
    competency.display_order = index + 1
    competency.save!
    competency
  end

  def seed_examples(competency, examples_text)
    could_improve, does_well = split_examples(examples_text)
    upsert_example(competency, "could_improve", could_improve)
    upsert_example(competency, "does_well", does_well)
  end

  def split_examples(text)
    could_improve = text[/Could Improve:\s*(.*?)(?:\nDoes Well:|\z)/m, 1]
    does_well = text[/Does Well:\s*(.*)/m, 1]
    [ could_improve&.strip, does_well&.strip ]
  end

  def upsert_example(competency, kind, body)
    return if body.blank?

    example = competency.rubric_examples.find_or_initialize_by(kind: kind)
    example.body = body
    example.save!
  end

  def seed_descriptors(competency, cells, levels_by_name)
    header_offset = 3 # Competency, Description, Examples
    LEVEL_COLUMNS.each_with_index do |level_name, i|
      behavior_text = cells[header_offset + i]
      next if behavior_text.blank?

      level = levels_by_name.fetch(level_name)
      descriptor = RubricDescriptor.find_or_initialize_by(
        competency: competency, level: level, rubric_version: RUBRIC_VERSION
      )
      descriptor.behavior_text = behavior_text
      descriptor.save!
    end
  end
end
