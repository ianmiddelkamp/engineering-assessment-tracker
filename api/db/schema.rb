# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_11_28_204000) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"

  create_table "active_storage_attachments", force: :cascade do |t|
    t.string "name", null: false
    t.string "record_type", null: false
    t.bigint "record_id", null: false
    t.bigint "blob_id", null: false
    t.datetime "created_at", null: false
    t.index ["blob_id"], name: "index_active_storage_attachments_on_blob_id"
    t.index ["record_type", "record_id", "name", "blob_id"], name: "index_active_storage_attachments_uniqueness", unique: true
  end

  create_table "active_storage_blobs", force: :cascade do |t|
    t.string "key", null: false
    t.string "filename", null: false
    t.string "content_type"
    t.text "metadata"
    t.string "service_name", null: false
    t.bigint "byte_size", null: false
    t.string "checksum"
    t.datetime "created_at", null: false
    t.index ["key"], name: "index_active_storage_blobs_on_key", unique: true
  end

  create_table "active_storage_variant_records", force: :cascade do |t|
    t.bigint "blob_id", null: false
    t.string "variation_digest", null: false
    t.index ["blob_id", "variation_digest"], name: "index_active_storage_variant_records_uniqueness", unique: true
  end

  create_table "assessment_ratings", force: :cascade do |t|
    t.bigint "assessment_id", null: false
    t.bigint "competency_id", null: false
    t.string "rating", default: "no_basis", null: false
    t.text "justification"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["assessment_id", "competency_id"], name: "index_assessment_ratings_on_assessment_competency", unique: true
    t.index ["assessment_id"], name: "index_assessment_ratings_on_assessment_id"
    t.index ["competency_id"], name: "index_assessment_ratings_on_competency_id"
  end

  create_table "assessments", force: :cascade do |t|
    t.bigint "person_id", null: false
    t.bigint "level_id", null: false
    t.string "assessor_kind", null: false
    t.string "period", null: false
    t.string "status", default: "draft", null: false
    t.text "working_toward"
    t.text "need_support"
    t.datetime "submitted_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["level_id"], name: "index_assessments_on_level_id"
    t.index ["person_id", "period", "assessor_kind"], name: "index_assessments_on_person_period_assessor_kind", unique: true, where: "((status)::text <> 'archived'::text)"
    t.index ["person_id"], name: "index_assessments_on_person_id"
  end

  create_table "competencies", force: :cascade do |t|
    t.string "name", null: false
    t.text "description", default: "", null: false
    t.integer "display_order", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["name"], name: "index_competencies_on_name", unique: true
  end

  create_table "evidences", force: :cascade do |t|
    t.bigint "person_id", null: false
    t.string "source_type", null: false
    t.string "source_ref"
    t.text "raw_content"
    t.date "occurred_on", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.bigint "note_id"
    t.index ["note_id"], name: "index_evidences_on_note_id"
    t.index ["person_id"], name: "index_evidences_on_person_id"
  end

  create_table "levels", force: :cascade do |t|
    t.string "name", null: false
    t.integer "display_order", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["name"], name: "index_levels_on_name", unique: true
  end

  create_table "note_suggestions", force: :cascade do |t|
    t.bigint "evidence_id", null: false
    t.bigint "person_id", null: false
    t.bigint "competency_id"
    t.string "kind"
    t.text "body", null: false
    t.string "status", default: "pending", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["competency_id"], name: "index_note_suggestions_on_competency_id"
    t.index ["evidence_id"], name: "index_note_suggestions_on_evidence_id"
    t.index ["person_id"], name: "index_note_suggestions_on_person_id"
  end

  create_table "notes", force: :cascade do |t|
    t.bigint "person_id", null: false
    t.bigint "competency_id"
    t.text "body", null: false
    t.date "occurred_on", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.boolean "archived", default: false, null: false
    t.integer "value_rating"
    t.index ["archived"], name: "index_notes_on_archived"
    t.index ["competency_id"], name: "index_notes_on_competency_id"
    t.index ["person_id"], name: "index_notes_on_person_id"
    t.check_constraint "value_rating IS NULL OR value_rating >= 1 AND value_rating <= 5", name: "notes_value_rating_range"
  end

  create_table "people", force: :cascade do |t|
    t.string "name", null: false
    t.boolean "is_self", default: false, null: false
    t.bigint "current_level_id", null: false
    t.string "title"
    t.boolean "active", default: true, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["current_level_id"], name: "index_people_on_current_level_id"
  end

  create_table "rubric_descriptors", force: :cascade do |t|
    t.bigint "competency_id", null: false
    t.bigint "level_id", null: false
    t.text "behavior_text", null: false
    t.integer "rubric_version", default: 1, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["competency_id", "level_id", "rubric_version"], name: "index_rubric_descriptors_on_competency_level_version", unique: true
    t.index ["competency_id"], name: "index_rubric_descriptors_on_competency_id"
    t.index ["level_id"], name: "index_rubric_descriptors_on_level_id"
  end

  create_table "rubric_examples", force: :cascade do |t|
    t.bigint "competency_id", null: false
    t.string "kind", null: false
    t.text "body", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["competency_id"], name: "index_rubric_examples_on_competency_id"
  end

  add_foreign_key "active_storage_attachments", "active_storage_blobs", column: "blob_id"
  add_foreign_key "active_storage_variant_records", "active_storage_blobs", column: "blob_id"
  add_foreign_key "assessment_ratings", "assessments"
  add_foreign_key "assessment_ratings", "competencies"
  add_foreign_key "assessments", "levels"
  add_foreign_key "assessments", "people"
  add_foreign_key "evidences", "notes"
  add_foreign_key "evidences", "people"
  add_foreign_key "note_suggestions", "competencies"
  add_foreign_key "note_suggestions", "evidences"
  add_foreign_key "note_suggestions", "people"
  add_foreign_key "notes", "competencies"
  add_foreign_key "notes", "people"
  add_foreign_key "people", "levels", column: "current_level_id"
  add_foreign_key "rubric_descriptors", "competencies"
  add_foreign_key "rubric_descriptors", "levels"
  add_foreign_key "rubric_examples", "competencies"
end
