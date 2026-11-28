class ChangeAssessmentsUniqueIndexToExcludeArchived < ActiveRecord::Migration[8.1]
  def change
    remove_index :assessments, name: "index_assessments_on_person_period_assessor_kind"
    add_index :assessments, [ :person_id, :period, :assessor_kind ],
      unique: true,
      where: "status <> 'archived'",
      name: "index_assessments_on_person_period_assessor_kind"
  end
end
