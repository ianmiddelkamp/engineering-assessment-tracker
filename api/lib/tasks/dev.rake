namespace :dev do
  desc "Clear notes, assessments, and analysis data — keeps people, rubric, levels, and competencies"
  task clear_activity: :environment do
    tables = %w[
      analyze_response_events
      analyze_responses
      ai_calibration_examples
      note_suggestions
      evidences
      assessment_ratings
      assessments
      notes
    ]

    tables.each do |table|
      count = ActiveRecord::Base.connection.execute("DELETE FROM #{table}").cmd_tuples
      puts "  cleared #{table} (#{count} rows)"
    end

    puts "Done."
  end
end
