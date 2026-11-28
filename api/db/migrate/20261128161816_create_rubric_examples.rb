class CreateRubricExamples < ActiveRecord::Migration[8.1]
  def change
    create_table :rubric_examples do |t|
      t.references :competency, null: false, foreign_key: true
      t.string :kind, null: false
      t.text :body, null: false

      t.timestamps
    end
  end
end
