# Assessment Tracker

A personal tool for running end-of-year engineering assessments against a competency rubric —
yours and the people you work with. The core problem it solves: by the time assessments are due,
it's hard to remember the specific things that happened months earlier. This app gives you a
place to jot evidence down as it happens, so writing the actual assessment later is a matter of
reviewing notes instead of reconstructing memory from scratch.

## Stack

- **API**: Ruby on Rails 8 (API-only), PostgreSQL
- **Frontend**: Angular, Angular Material
- **Everything runs in Docker** — no local Ruby/Node install required

## Core concepts

- **People** — anyone you track, including yourself (flagged `is_self`). Each person has a
  current rubric level (SWE1–SWE5, SEC2).
- **Rubric** — 9 competencies × 6 levels, parsed from `knowledge_base/Rubric/Rubric.html` into the
  database by a seed task. Each competency/level pair has behavioral descriptor text, plus
  "could improve" / "does well" examples.
- **Notes** — a dated, competency-tagged observation about a person. This is the thing you add in
  the moment, not at year-end.
- **Evidence** — the receipts behind a note: text (markdown supported), a link, or both. A note
  can carry any number of evidence items. Evidence also backs the record even without a note yet
  (e.g. the planned AI-extraction flow creates evidence first, then a note once you accept a
  suggestion).
- **Assessments** — a self-assessment or an assessment of someone else, scoped to a period (e.g.
  "2026"). Rates every competency on a 4-point scale (No basis to judge / Approaching / Meeting /
  Exceeding) against the rubric text for that person's level, with a written example per rating.
  Self-assessments also get a "looking ahead" section. Assessments can be finalized or archived.
- **Activity feed** — a merged, recency-sorted view of recent notes and assessment activity across
  everyone, shown on the home page.

## Running it

```bash
docker compose up
```

- Web app: http://localhost:4200
- API: http://localhost:3000

First time setup (migrate the database and seed the rubric):

```bash
docker compose exec api bin/rails db:create db:migrate db:seed
```

`db:seed` parses `knowledge_base/Rubric/Rubric.html` into competencies/levels/descriptors/examples
and creates a `Person` record flagged `is_self` for your own self-assessments. Re-running the
rubric parser (`bin/rails rubric:seed`) is safe — it's idempotent, so it's fine to rerun after
editing the rubric sheet.

## Running tests

Backend (Rails/minitest, against a dedicated `app_test` database):

```bash
docker compose exec api bin/test
```

Frontend (Angular/Vitest):

```bash
docker compose exec web npx ng test --watch=false
```

## Project layout

```
api/              Rails API
  app/models/          Competency, Level, RubricDescriptor, RubricExample, Person, Evidence,
                        Note, Assessment, AssessmentRating, NoteSuggestion
  app/controllers/api/v1/   JSON API, namespaced under /api/v1
  app/services/         RubricSeeder (parses the rubric sheet), AssessmentExporter (markdown export)
  app/serializers/       Small shared JSON shaping (EvidenceSerializer)

web/              Angular app
  src/app/home/              Home page: advocacy prompt, activity feed, quick actions
  src/app/people/            People list, person detail, note add/edit form
  src/app/notes/             Global notes page
  src/app/assessments/       Assessment rating form
  src/app/rubric/            Shared rubric-level-range display component
  src/app/shared/            Confirmation dialog, markdown rendering, evidence list item
  src/app/services/          One HTTP service per API resource

knowledge_base/   Source rubric (Rubric.html) — the single source of truth the seed task parses
```

## Notable design decisions

- **Rubric level ≠ assessment rating.** A person's level (SWE1–SWE5/SEC2) picks which column of
  the rubric to read; the actual rating is a separate 4-point scale (No basis to judge /
  Approaching / Meeting / Exceeding) judged against that column's text.
- **Assessing someone isn't "being their manager."** The UI derives self vs. other automatically
  from whether the person is you — there's no manual picker, and no assumption of a management
  relationship.
- **Archiving, not deleting.** Both notes and assessments use an archived flag rather than
  destructive deletes, so history stays available but doesn't clutter the active view.
- **Evidence source types are free text**, not an enum — the rubric names all kinds of sources
  (PRs, Jira tickets, postmortems, SR&ED logs, meeting transcripts, ...) and locking that down
  would mean a migration every time a new one came up.
