class AddPersonAliasesAndAnalyzeEventPerson < ActiveRecord::Migration[8.0]
  def change
    add_reference :analyze_response_events, :person, foreign_key: true

    create_table :person_aliases do |t|
      t.references :person, null: false, foreign_key: true
      t.string :name, null: false
      t.timestamps
    end
    add_index :person_aliases, "LOWER(name)", unique: true, name: "index_person_aliases_on_lower_name"
  end
end
