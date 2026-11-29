class SplitPersonNameIntoFirstLast < ActiveRecord::Migration[8.0]
  def up
    add_column :people, :first_name, :string
    add_column :people, :last_name, :string

    Person.reset_column_information
    Person.find_each do |person|
      parts = person.name.strip.split(/\s+/, 2)
      person.update_columns(first_name: parts[0] || '', last_name: parts[1] || '')
    end

    change_column_null :people, :first_name, false
    change_column_null :people, :last_name, false

    remove_column :people, :name
  end

  def down
    add_column :people, :name, :string

    Person.reset_column_information
    Person.find_each do |person|
      person.update_columns(name: [person.first_name, person.last_name].reject(&:blank?).join(' '))
    end

    change_column_null :people, :name, false
    remove_column :people, :first_name
    remove_column :people, :last_name
  end
end
