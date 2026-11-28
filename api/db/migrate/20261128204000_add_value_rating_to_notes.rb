class AddValueRatingToNotes < ActiveRecord::Migration[8.1]
  def change
    add_column :notes, :value_rating, :integer
    add_check_constraint :notes,
      "value_rating IS NULL OR value_rating BETWEEN 1 AND 5",
      name: "notes_value_rating_range"
  end
end
