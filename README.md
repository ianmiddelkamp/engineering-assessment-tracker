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
- **Rubric** — competencies × levels, loaded from a YAML file into the database by a seed task.
  Each competency/level pair has behavioral descriptor text, plus "could improve" / "does well"
  examples. Your real rubric is proprietary, so it isn't committed — see "Rubric content" below.
- **Notes** — a dated, competency-tagged observation about a person, with an optional 1–5 value
  rating. Add or edit notes manually, or create one from an AI-extracted event. This is the thing
  you add in the moment, not at year-end.
- **Evidence** — the receipts behind a note: text (markdown supported), a link, or both. A note
  can carry any number of evidence items. The AI analysis page can turn an extracted event into a
  note with its source excerpt and optional source link attached as evidence.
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

AI analysis requires an Anthropic API key. Add it to a root-level `.env` file
(which is gitignored) before starting the API:

```dotenv
ANTHROPIC_API_KEY=your_anthropic_api_key
```

If Compose is already running, recreate the API container after adding the key:

```bash
docker compose up -d --force-recreate api
```

### AI analysis

Open **AI analysis** from the home page to paste meeting notes, chat transcripts, or other text,
or upload a text-based file. You can also provide an optional source URL. The analyzer suggests
competency events, note text, a supporting excerpt, and an event date. It checks transcript
headers and timestamps for dates; if Claude's response omits a date, the API tries the source
header before leaving it blank.

Review the suggested event, optionally rate its value from 1–5 stars, and choose **Save as note**.
The suggested note text is saved as the note body; only the source excerpt and optional URL are
attached as evidence. If an analysis response is incomplete or invalid, the page displays an
error and recommends trying a shorter section of content.

### Database setup

First-time setup (create the databases, run migrations, and seed the rubric):

```bash
docker compose exec api bin/rails db:create db:migrate db:seed
```

For an existing checkout after pulling new migrations, apply them with:

```bash
docker compose exec api bin/rails db:migrate
```

`db:seed` loads competencies/levels/descriptors/examples from a rubric YAML file (see "Rubric
content" below) and creates a `Person` record flagged `is_self` for your own self-assessments.
Re-running the rubric loader (`bin/rails rubric:seed`) is safe — it's idempotent, so it's fine to
rerun after editing the rubric.

### Rubric content

`RubricSeeder` loads from, in order of preference:

1. `knowledge_base/Rubric/rubric.local.yml` — your real rubric. **Gitignored** — this is
   proprietary internal content (specific product/process examples that would identify an
   employer), so it never gets committed. To seed your real rubric, put it at this path
   (`rubric_version`, `levels: [{name, display_order}]`, `competencies: [{name, description,
   display_order, examples: {could_improve, does_well}, descriptors: {LEVEL_NAME => text}}]`) and
   run `bin/rails rubric:seed`.
2. `knowledge_base/Rubric/sample_rubric.yml` — a small generic placeholder, committed to the repo,
   used when no local rubric is present. This is what a fresh clone seeds from.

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
  app/services/         ContentAnalyzer (AI event extraction), RubricSeeder (loads rubric YAML),
                        AssessmentExporter (markdown export)
  app/serializers/       Small shared JSON shaping (EvidenceSerializer)

web/              Angular app
  src/app/home/              Home page: advocacy prompt, activity feed, quick actions
  src/app/ai-analysis/       AI event analysis and note creation
  src/app/people/            People list, person detail, note add/edit form
  src/app/notes/             Global notes page
  src/app/assessments/       Assessment rating form
  src/app/rubric/            Shared rubric-level-range display component
  src/app/shared/            Confirmation dialog, markdown rendering, evidence list item,
                             note value rating
  src/app/services/          One HTTP service per API resource

knowledge_base/   Rubric YAML — sample_rubric.yml (committed) and rubric.local.yml (gitignored,
                  your real one). See "Rubric content" above.
```

## Notable design decisions

- **Rubric level ≠ assessment rating.** A person's level (SWE1–SWE5/SEC2) picks which column of
  the rubric to read; the actual rating is a separate 4-point scale (No basis to judge /
  Approaching / Meeting / Exceeding) judged against that column's text.
- **Note value ≠ assessment rating.** A note's optional 1–5 stars are a quick way to rank the
  usefulness or importance of an observation. They do not replace the assessment's competency
  rating.
- **Assessing someone isn't "being their manager."** The UI derives self vs. other automatically
  from whether the person is you — there's no manual picker, and no assumption of a management
  relationship.
- **Archiving, not deleting.** Both notes and assessments use an archived flag rather than
  destructive deletes, so history stays available but doesn't clutter the active view.
- **Evidence source types are free text**, not an enum — evidence can come from all kinds of
  sources (PRs, ticket systems, postmortems, meeting transcripts, internal logs, ...) and locking
  that down would mean a migration every time a new one came up.
- **AI analysis creates notes from events.** The event's suggested note body becomes the note;
  its quoted source excerpt and optional URL are kept as evidence rather than duplicating the note
  body as another evidence item.
