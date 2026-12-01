class CreateAnalyzeResponsePersonLinks < ActiveRecord::Migration[8.0]
  def up
    create_table :analyze_response_person_links do |t|
      t.references :analyze_response, null: false, foreign_key: true
      t.references :person, null: false, foreign_key: true
      t.references :person_alias, foreign_key: true
      t.string :source_name, null: false
      t.string :link_type, null: false
      t.boolean :alias_created, default: false, null: false
      t.timestamps
    end

    add_index :analyze_response_person_links, "analyze_response_id, LOWER(source_name)",
      unique: true, name: "index_analyze_response_person_links_on_response_and_source"
    add_check_constraint :analyze_response_person_links,
      "link_type IN ('user', 'alias')",
      name: "analyze_response_person_links_link_type_check"
    add_reference :analyze_response_events, :analyze_response_person_link,
      foreign_key: { on_delete: :nullify }

    execute <<~SQL
      INSERT INTO analyze_response_person_links
        (analyze_response_id, person_id, person_alias_id, source_name, link_type, alias_created, created_at, updated_at)
      SELECT DISTINCT ON (events.analyze_response_id, LOWER(COALESCE(events.original_person_name, events.person_name)))
        events.analyze_response_id,
        events.person_id,
        person_aliases.id,
        COALESCE(events.original_person_name, events.person_name),
        'user',
        events.person_alias_created,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
      FROM analyze_response_events events
      LEFT JOIN person_aliases
        ON person_aliases.person_id = events.person_id
        AND LOWER(person_aliases.name) = LOWER(COALESCE(events.original_person_name, events.person_name))
      WHERE events.person_id IS NOT NULL
        AND events.person_link_removed = FALSE
      ORDER BY events.analyze_response_id, LOWER(COALESCE(events.original_person_name, events.person_name)), events.id
    SQL

    execute <<~SQL
      UPDATE analyze_response_events events
      SET analyze_response_person_link_id = links.id
      FROM analyze_response_person_links links
      WHERE events.analyze_response_id = links.analyze_response_id
        AND events.person_id = links.person_id
        AND LOWER(COALESCE(events.original_person_name, events.person_name)) = LOWER(links.source_name)
        AND events.person_link_removed = FALSE
    SQL
  end

  def down
    remove_reference :analyze_response_events, :analyze_response_person_link, foreign_key: true
    drop_table :analyze_response_person_links
  end
end
