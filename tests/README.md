# Stats Store Testing

Vitest tests live under `tests/`; the HTTP integration script runs separately against a configured server.

## Local checks

```sh
pnpm test
pnpm test:api
pnpm test:components
pnpm test:coverage
```

Use `pnpm test:watch` for watch mode and `pnpm test:ui` for interactive runs. Vitest runs API tests in Node.js and UI tests in jsdom. The appcast tests include a local HTTP server and work without Supabase.

## HTTP integration

Run against a disposable local deployment on port 3000. Successful requests write reports. Register the name `Vibe Tunnel` in `display_name` or `name` with bundle ID `com.amantus.vibetunnel` and working stable and prerelease feeds. The bootstrap name `VibeTunnel` lacks the space. The shell script also requests the example app `com.example.anothergreatpp`.

```sh
node tests/appcast-integration.test.mjs
./test-appcast-proxy.sh
```

The Node suite honors `TEST_URL`. The shell script prints response bodies and status codes for manual inspection. Its last two checks should return 404 for an unknown app and 400 for a missing identifier.

## CI/CD Integration

CI runs on pull requests targeting main and pushes to main. See `.github/workflows/ci.yml`. Linux runs coverage and the lint/type gates; Linux, macOS, and Windows all run the tests and production build on Node.js 24. Linux also checks the exact Node.js 24.15.0 minimum and the current Node.js 26 release.

## Database checks

CI bootstraps every SQL migration in disposable PostgreSQL 17 and 18 databases and checks the report triggers and cached aggregates. The concurrency regression uses PostgreSQL contrib's `dblink` extension and a lock barrier to coordinate independent transactions. To run locally with a fresh test database and `psql` installed:

```sh
PGHOST=localhost PGUSER=postgres PGDATABASE=stats_store_test bash scripts/test-database.sh
```

The database name must end in `_test`. Use a newly created disposable database: the script applies the full bootstrap schema before running the transactional checks in `tests/database/`.
