class CreateAnalyzeResponses < ActiveRecord::Migration[8.0]
  def change
    create_table :analyze_responses do |t|
      t.text :input_content, null: false
      t.string :source_ref
      t.timestamps
    end

    create_table :analyze_response_events do |t|
      t.references :analyze_response, null: false, foreign_key: true
      t.references :note, foreign_key: true
      t.string :person_name, null: false
      t.string :competency_name, null: false
      t.text :event_summary, null: false
      t.text :suggested_note_body, null: false
      t.text :evidence_excerpt
      t.string :occurred_on
      t.integer :value_rating
      t.timestamps
    end
  end
end
