class AssessmentExporter
  RATING_LABELS = {
    "no_basis" => "No basis to judge",
    "approaching" => "Approaching",
    "meeting" => "Meeting",
    "exceeding" => "Exceeding"
  }.freeze

  def initialize(assessment)
    @assessment = assessment
  end

  def to_markdown
    lines = []
    lines << "# #{title} (#{@assessment.period})"
    lines << ""
    lines << "Level: #{@assessment.level.name}  "
    lines << "Status: #{@assessment.status}  "
    lines << ""

    @assessment.assessment_ratings.includes(:competency).references(:competency).order("competencies.display_order").each do |rating|
      lines << "## #{rating.competency.name}"
      lines << ""
      lines << "**Rating:** #{RATING_LABELS.fetch(rating.rating, rating.rating)}"
      lines << ""
      lines << (rating.justification.presence || "_No example given._")
      lines << ""
    end

    if @assessment.working_toward.present? || @assessment.need_support.present?
      lines << "## Looking ahead"
      lines << ""
      lines << "**What you're working toward:** #{@assessment.working_toward}" if @assessment.working_toward.present?
      lines << "**Where you need support:** #{@assessment.need_support}" if @assessment.need_support.present?
    end

    lines.join("\n")
  end

  private

  def title
    @assessment.assessor_kind == "self" ? "#{@assessment.person.name} — Self Assessment" : "Assessment of #{@assessment.person.name}"
  end
end
