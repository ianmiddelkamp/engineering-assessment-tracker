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
  current rubric level (SWE1–SWE5, SEC2) and can have aliases such as a username used in PR
  reviews.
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
- **Activity feed** — a merged, recency-sorted view of recent notes, assessments, and AI analysis
  sessions across everyone, shown on the home page.
- **AI calibration** — when a note is rated 1 or 5 stars, a secondary Haiku call generates a
  one-sentence calibration label (why it's strong or weak evidence) stored in
  `ai_calibration_examples`. Future analysis runs inject the most recent paired strong/weak
  examples per competency into the system prompt, giving Claude a concrete quality bar to work
  against. Calibration is tied to the event record so it fires at most once per event and resets
  if the rating changes.

## Running it

```bash
docker compose up
```

- Web app: http://localhost:4200
- API: http://localhost:3000

AI analysis requires an Anthropic API key. Add it to a root-level `.env` file
(which is gitignored) before starting the API. Copy `.env.example` and replace
the placeholders:

```dotenv
ANTHROPIC_API_KEY=your_anthropic_api_key
GITHUB_TOKEN=
```

If Compose is already running, recreate the API container after adding the key:

```bash
docker compose up -d --force-recreate api
```

### AI analysis

Open **AI analysis** from the home page to paste meeting notes, chat transcripts, or other text,
or upload a text-based file. You can also provide an optional source URL. After analysis, you are
taken to the response review page automatically.

The analyzer (Claude Opus) finds competency events and returns them with note text, a supporting
excerpt, and an event date. It also surfaces people found in the content who aren't yet in your
team — you can add them directly from the review page before saving their events.

Known aliases are included when the analyzer identifies people, so a PR username can resolve to
the corresponding person. If a suggested person is someone already in your team, link them on the
review page and optionally add the suggested name as an alias. Events then display the person's
canonical name. Each response stores its own link records; the review page shows and lets you
remove user-created links. Removing an alias also removes its response links and unlinks their
events.

On the review page, rate each event from 1–5 stars and choose **Save as note**. Rating 1 or 5
triggers a calibration label (via Claude Haiku) that is stored and injected into future analyses.
Events and their outcomes (saved note, rating, calibration status) are persisted so you can come
back and finish reviewing later. All past sessions are listed under **Analysis history**.

If an analysis response is incomplete or invalid, the page displays an error and recommends trying
a shorter section of content.

### Database setup

For first-time setup, create and migrate the Rails database explicitly:

```bash
docker compose exec api bin/rails db:create db:migrate
```

Then seed the rubric after configuring it. For an existing checkout after pulling new migrations,
apply them with:

```bash
docker compose exec api bin/rails db:migrate
```

Compose creates the PostgreSQL container and `app_development` database, but the development API
container does not run database preparation automatically. On first run, after the rubric is
seeded, the web app will redirect to a setup screen where you create your own person record
(`is_self: true`).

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

Seed the rubric after choosing or creating a rubric file:

```bash
docker compose exec api bin/rails db:seed
```

`db:seed` loads competencies, levels, descriptors, and examples through `RubricSeeder`.
Re-running the rubric loader directly is also safe because it is idempotent:

```bash
docker compose exec api bin/rails rubric:seed
```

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
                        Note, Assessment, AssessmentRating, NoteSuggestion,
                        AiCalibrationExample, PersonAlias, AnalyzeResponse,
                        AnalyzeResponseEvent, AnalyzeResponsePersonLink
  app/controllers/api/v1/   JSON API, namespaced under /api/v1
  app/services/         ContentAnalyzer (AI event extraction), CalibrationLabelGenerator
                        (AI calibration labels), RubricSeeder (loads rubric YAML),
                        AssessmentExporter (markdown export)
  app/jobs/             GenerateCalibrationExampleJob (enqueued on 1/5-star note saves)
  app/serializers/       Small shared JSON shaping (EvidenceSerializer)

web/              Angular app
  src/app/home/              Home page: advocacy prompt, activity feed, quick actions
  src/app/setup/             First-run setup screen (creates is_self person)
  src/app/ai-analysis/       AI event analysis
  src/app/analyze-responses/ Analysis history list and interactive review/save page
  src/app/people/            People list, person detail, note add/edit form
  src/app/notes/             Global notes page
  src/app/assessments/       Assessment rating form
  src/app/rubric/            Shared rubric-level-range display component
  src/app/shared/            Confirmation dialog, markdown rendering, evidence list item,
                             note value rating (with calibrating indicator)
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
- **Archiving in routine workflows.** The UI archives notes and assessments so history stays
  available but doesn't clutter the active view. Deleting a person also removes their dependent
  records; response events linked through their aliases are unlinked.
- **Evidence source types are free text**, not an enum — evidence can come from all kinds of
  sources (PRs, ticket systems, postmortems, meeting transcripts, internal logs, ...) and locking
  that down would mean a migration every time a new one came up.
- **AI analysis creates notes from events.** The event's suggested note body becomes the note;
  its quoted source excerpt and optional URL are kept as evidence rather than duplicating the note
  body as another evidence item.
- **Analysis sessions and person links are persisted.** Every analysis run is saved as an
  `AnalyzeResponse` with its events and response-specific person-link records. Alias matches are
  recorded separately from user-created links. You can return to a session later to rate and save
  events you skipped the first time.
- **First run redirects to setup.** There's no seeded "Me" person — a route guard checks for an
  `is_self` person on the home route and redirects to `/setup` if none exists. The setup form
  creates your own person record with `is_self: true`.
