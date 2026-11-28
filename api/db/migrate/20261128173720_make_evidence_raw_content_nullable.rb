class MakeEvidenceRawContentNullable < ActiveRecord::Migration[8.1]
  def change
    change_column_null :evidences, :raw_content, true
  end
end
