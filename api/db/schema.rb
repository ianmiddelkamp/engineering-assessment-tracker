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

ActiveRecord::Schema[8.1].define(version: 2026_12_01_020000) do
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

  create_table "ai_calibration_examples", force: :cascade do |t|
    t.bigint "note_id"
    t.bigint "competency_id", null: false
    t.string "polarity", null: false
    t.string "body", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["competency_id"], name: "index_ai_calibration_examples_on_competency_id"
    t.index ["note_id"], name: "index_ai_calibration_examples_on_note_id"
    t.index ["polarity", "created_at"], name: "index_ai_calibration_examples_on_polarity_and_created_at"
    t.check_constraint "polarity::text = ANY (ARRAY['strong'::character varying::text, 'weak'::character varying::text])", name: "ai_calibration_examples_polarity_check"
  end

  create_table "analyze_response_events", force: :cascade do |t|
    t.bigint "analyze_response_id", null: false
    t.bigint "note_id"
    t.string "person_name", null: false
    t.string "competency_name", null: false
    t.text "event_summary", null: false
    t.text "suggested_note_body", null: false
    t.text "evidence_excerpt"
    t.string "occurred_on"
    t.integer "value_rating"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.boolean "calibration_fired", default: false, null: false
    t.bigint "person_id"
    t.string "original_person_name"
    t.boolean "person_alias_created", default: false, null: false
    t.boolean "person_link_removed", default: false, null: false
    t.bigint "analyze_response_person_link_id"
    t.index ["analyze_response_id"], name: "index_analyze_response_events_on_analyze_response_id"
    t.index ["analyze_response_person_link_id"], name: "idx_on_analyze_response_person_link_id_cb457e5855"
    t.index ["note_id"], name: "index_analyze_response_events_on_note_id"
    t.index ["person_id"], name: "index_analyze_response_events_on_person_id"
  end

  create_table "analyze_response_person_links", force: :cascade do |t|
    t.bigint "analyze_response_id", null: false
    t.bigint "person_id", null: false
    t.bigint "person_alias_id"
    t.string "source_name", null: false
    t.string "link_type", null: false
    t.boolean "alias_created", default: false, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index "analyze_response_id, lower((source_name)::text)", name: "index_analyze_response_person_links_on_response_and_source", unique: true
    t.index ["analyze_response_id"], name: "index_analyze_response_person_links_on_analyze_response_id"
    t.index ["person_alias_id"], name: "index_analyze_response_person_links_on_person_alias_id"
    t.index ["person_id"], name: "index_analyze_response_person_links_on_person_id"
    t.check_constraint "link_type::text = ANY (ARRAY['user'::character varying, 'alias'::character varying]::text[])", name: "analyze_response_person_links_link_type_check"
  end

  create_table "analyze_responses", force: :cascade do |t|
    t.text "input_content", null: false
    t.string "source_ref"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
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
    t.boolean "is_self", default: false, null: false
    t.bigint "current_level_id", null: false
    t.string "title"
    t.boolean "active", default: true, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "first_name", null: false
    t.string "last_name", null: false
    t.string "avatar_url"
    t.index ["current_level_id"], name: "index_people_on_current_level_id"
  end

  create_table "person_aliases", force: :cascade do |t|
    t.bigint "person_id", null: false
    t.string "name", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index "lower((name)::text)", name: "index_person_aliases_on_lower_name", unique: true
    t.index ["person_id"], name: "index_person_aliases_on_person_id"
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

  create_table "solid_queue_batch_executions", force: :cascade do |t|
    t.bigint "job_id", null: false
    t.bigint "batch_id", null: false
    t.datetime "created_at", null: false
    t.index ["batch_id"], name: "index_solid_queue_batch_executions_on_batch_id"
    t.index ["job_id"], name: "index_solid_queue_batch_executions_on_job_id", unique: true
  end

  create_table "solid_queue_batches", force: :cascade do |t|
    t.string "active_job_batch_id"
    t.string "description"
    t.text "on_finish"
    t.text "on_success"
    t.text "on_failure"
    t.text "metadata"
    t.integer "total_jobs", default: 0, null: false
    t.integer "completed_jobs", default: 0, null: false
    t.integer "failed_jobs", default: 0, null: false
    t.datetime "enqueued_at"
    t.datetime "finished_at"
    t.datetime "failed_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["active_job_batch_id"], name: "index_solid_queue_batches_on_active_job_batch_id", unique: true
    t.index ["finished_at"], name: "index_solid_queue_batches_on_finished_at"
  end

  create_table "solid_queue_blocked_executions", force: :cascade do |t|
    t.bigint "job_id", null: false
    t.string "queue_name", null: false
    t.integer "priority", default: 0, null: false
    t.string "concurrency_key", null: false
    t.datetime "expires_at", null: false
    t.datetime "created_at", null: false
    t.index ["concurrency_key", "priority", "job_id"], name: "index_solid_queue_blocked_executions_for_release"
    t.index ["expires_at", "concurrency_key"], name: "index_solid_queue_blocked_executions_for_maintenance"
    t.index ["job_id"], name: "index_solid_queue_blocked_executions_on_job_id", unique: true
  end

  create_table "solid_queue_claimed_executions", force: :cascade do |t|
    t.bigint "job_id", null: false
    t.bigint "process_id"
    t.datetime "created_at", null: false
    t.index ["job_id"], name: "index_solid_queue_claimed_executions_on_job_id", unique: true
    t.index ["process_id", "job_id"], name: "index_solid_queue_claimed_executions_on_process_id_and_job_id"
  end

  create_table "solid_queue_failed_executions", force: :cascade do |t|
    t.bigint "job_id", null: false
    t.text "error"
    t.datetime "created_at", null: false
    t.index ["job_id"], name: "index_solid_queue_failed_executions_on_job_id", unique: true
  end

  create_table "solid_queue_jobs", force: :cascade do |t|
    t.string "queue_name", null: false
    t.string "class_name", null: false
    t.text "arguments"
    t.integer "priority", default: 0, null: false
    t.string "active_job_id"
    t.datetime "scheduled_at"
    t.datetime "finished_at"
    t.string "concurrency_key"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.bigint "batch_id"
    t.index ["active_job_id"], name: "index_solid_queue_jobs_on_active_job_id"
    t.index ["batch_id"], name: "index_solid_queue_jobs_on_batch_id"
    t.index ["class_name"], name: "index_solid_queue_jobs_on_class_name"
    t.index ["finished_at"], name: "index_solid_queue_jobs_on_finished_at"
    t.index ["queue_name", "finished_at"], name: "index_solid_queue_jobs_for_filtering"
    t.index ["scheduled_at", "finished_at"], name: "index_solid_queue_jobs_for_alerting"
  end

  create_table "solid_queue_pauses", force: :cascade do |t|
    t.string "queue_name", null: false
    t.datetime "created_at", null: false
    t.index ["queue_name"], name: "index_solid_queue_pauses_on_queue_name", unique: true
  end

  create_table "solid_queue_processes", force: :cascade do |t|
    t.string "kind", null: false
    t.datetime "last_heartbeat_at", null: false
    t.bigint "supervisor_id"
    t.integer "pid", null: false
    t.string "hostname"
    t.text "metadata"
    t.datetime "created_at", null: false
    t.string "name", null: false
    t.index ["last_heartbeat_at"], name: "index_solid_queue_processes_on_last_heartbeat_at"
    t.index ["name", "supervisor_id"], name: "index_solid_queue_processes_on_name_and_supervisor_id", unique: true
    t.index ["supervisor_id"], name: "index_solid_queue_processes_on_supervisor_id"
  end

  create_table "solid_queue_ready_executions", force: :cascade do |t|
    t.bigint "job_id", null: false
    t.string "queue_name", null: false
    t.integer "priority", default: 0, null: false
    t.datetime "created_at", null: false
    t.index ["job_id"], name: "index_solid_queue_ready_executions_on_job_id", unique: true
    t.index ["priority", "job_id"], name: "index_solid_queue_poll_all"
    t.index ["queue_name", "priority", "job_id"], name: "index_solid_queue_poll_by_queue"
  end

  create_table "solid_queue_recurring_executions", force: :cascade do |t|
    t.bigint "job_id", null: false
    t.string "task_key", null: false
    t.datetime "run_at", null: false
    t.datetime "created_at", null: false
    t.index ["job_id"], name: "index_solid_queue_recurring_executions_on_job_id", unique: true
    t.index ["task_key", "run_at"], name: "index_solid_queue_recurring_executions_on_task_key_and_run_at", unique: true
  end

  create_table "solid_queue_recurring_tasks", force: :cascade do |t|
    t.string "key", null: false
    t.string "schedule", null: false
    t.string "command", limit: 2048
    t.string "class_name"
    t.text "arguments"
    t.string "queue_name"
    t.integer "priority", default: 0
    t.boolean "static", default: true, null: false
    t.text "description"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["key"], name: "index_solid_queue_recurring_tasks_on_key", unique: true
    t.index ["static"], name: "index_solid_queue_recurring_tasks_on_static"
  end

  create_table "solid_queue_scheduled_executions", force: :cascade do |t|
    t.bigint "job_id", null: false
    t.string "queue_name", null: false
    t.integer "priority", default: 0, null: false
    t.datetime "scheduled_at", null: false
    t.datetime "created_at", null: false
    t.index ["job_id"], name: "index_solid_queue_scheduled_executions_on_job_id", unique: true
    t.index ["scheduled_at", "priority", "job_id"], name: "index_solid_queue_dispatch_all"
  end

  create_table "solid_queue_semaphores", force: :cascade do |t|
    t.string "key", null: false
    t.integer "value", default: 1, null: false
    t.datetime "expires_at", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["expires_at"], name: "index_solid_queue_semaphores_on_expires_at"
    t.index ["key", "value"], name: "index_solid_queue_semaphores_on_key_and_value"
    t.index ["key"], name: "index_solid_queue_semaphores_on_key", unique: true
  end

  add_foreign_key "active_storage_attachments", "active_storage_blobs", column: "blob_id"
  add_foreign_key "active_storage_variant_records", "active_storage_blobs", column: "blob_id"
  add_foreign_key "ai_calibration_examples", "competencies"
  add_foreign_key "ai_calibration_examples", "notes"
  add_foreign_key "analyze_response_events", "analyze_response_person_links", on_delete: :nullify
  add_foreign_key "analyze_response_events", "analyze_responses"
  add_foreign_key "analyze_response_events", "notes"
  add_foreign_key "analyze_response_events", "people"
  add_foreign_key "analyze_response_person_links", "analyze_responses"
  add_foreign_key "analyze_response_person_links", "people"
  add_foreign_key "analyze_response_person_links", "person_aliases"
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
  add_foreign_key "person_aliases", "people"
  add_foreign_key "rubric_descriptors", "competencies"
  add_foreign_key "rubric_descriptors", "levels"
  add_foreign_key "rubric_examples", "competencies"
  add_foreign_key "solid_queue_batch_executions", "solid_queue_batches", column: "batch_id", on_delete: :cascade
  add_foreign_key "solid_queue_batch_executions", "solid_queue_jobs", column: "job_id", on_delete: :cascade
  add_foreign_key "solid_queue_blocked_executions", "solid_queue_jobs", column: "job_id", on_delete: :cascade
  add_foreign_key "solid_queue_claimed_executions", "solid_queue_jobs", column: "job_id", on_delete: :cascade
  add_foreign_key "solid_queue_failed_executions", "solid_queue_jobs", column: "job_id", on_delete: :cascade
  add_foreign_key "solid_queue_ready_executions", "solid_queue_jobs", column: "job_id", on_delete: :cascade
  add_foreign_key "solid_queue_recurring_executions", "solid_queue_jobs", column: "job_id", on_delete: :cascade
  add_foreign_key "solid_queue_scheduled_executions", "solid_queue_jobs", column: "job_id", on_delete: :cascade
end
