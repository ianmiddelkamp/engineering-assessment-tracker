# Assessment Tracker Web

Angular frontend for the Assessment Tracker. The supported development setup runs through Docker
Compose from the repository root; see the root [README](../README.md) for startup and application
setup.

Useful commands from the repository root:

```bash
docker compose exec web npm run build
docker compose exec web npx ng test --watch=false
```

The app is served at http://localhost:4200 when the Compose stack is running. Unit tests use
Vitest; end-to-end testing is not currently configured.
