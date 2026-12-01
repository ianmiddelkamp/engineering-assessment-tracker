class AddPersonLinkRemovalTracking < ActiveRecord::Migration[8.0]
  def change
    add_column :analyze_response_events, :original_person_name, :string
    add_column :analyze_response_events, :person_alias_created, :boolean, default: false, null: false
    add_column :analyze_response_events, :person_link_removed, :boolean, default: false, null: false
  end
end
