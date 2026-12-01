# Assessment Tracker API

Rails JSON API for the Assessment Tracker, namespaced under `/api/v1`. The supported setup uses
Docker Compose from the repository root; see the root [README](../README.md) for stack startup,
environment configuration, database setup, rubric seeding, and application behavior.

Useful commands from the repository root:

```bash
docker compose exec api bin/rails db:migrate
docker compose exec api bin/rails db:seed
docker compose exec api bin/test
```

`bin/test` prepares and uses the dedicated `app_test` database.
