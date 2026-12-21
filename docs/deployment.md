# Self-host stats.store

Use a separate Supabase project for testing. Successful appcast and ingest requests write telemetry. The supplied row-level policies allow public reads of reports and aggregates. Review [data handling](architecture.md) before collecting real reports.

## Step 1: Set up Supabase

For a new database, run every numbered SQL file in `scripts/` from `01-create-apps-table.sql` through `18-filter-unknown-values.sql` in numeric order. Gaps are intentional. The scripts include example applications. Existing installations should apply only outstanding migrations.

Apply `supabase/migrations/` in timestamp order. With the Supabase CLI, link the checkout to the intended project and review pending changes first. Supply the project reference via `SUPABASE_PROJECT_REF` and enter the database password when prompted. Keep local migration credentials separate from the application's environment.

```sh
supabase link --project-ref "$SUPABASE_PROJECT_REF"
supabase db push --dry-run
supabase db push
```

Apply each migration atomically. The CLI batches regular statements in a transaction. If applying a migration with `psql`, use `--single-transaction -v ON_ERROR_STOP=1 -f <migration.sql>` so both sides of a trigger change become visible together.

The migrations add `realtime_events` and `stats_cache` to the Supabase Realtime publication if it exists. Verify both tables in the project's replication settings. See [real-time setup](realtime-setup.md) for connection and event troubleshooting.

## Step 2: Configure the application

For development, keep these values in `.env.local`. For Vercel, import the GitHub repository and configure them in project settings before building. Use separate values for preview and production deployments.

| Name                                  | Use                                                           |
| ------------------------------------- | ------------------------------------------------------------- |
| `SUPABASE_URL`                        | Project URL for server requests.                              |
| `SUPABASE_SERVICE_ROLE_KEY`           | Server-only service role key. It bypasses row-level security. |
| `NEXT_PUBLIC_SUPABASE_URL`            | Same project URL for browser subscriptions.                   |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`       | Public anonymous key for those subscriptions.                 |
| `NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS` | Optional. Set to `1` to enable Vercel Web Analytics.          |

Keep the service role key out of public variables and source control. Next.js embeds public values at build time. Rebuild after changing them.

Use Node.js 24.15+ on the 24.x line or Node.js 26+ and the pnpm version pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000), [register an app](app-registration.md), and try the [direct ingest example](SPARKLE_INTEGRATION.md). Check that the report appears for the selected app and UTC date. For Sparkle clients, configure the [appcast proxy](APPCAST_PROXY.md).

## Updates

Apply pending database migrations when updating a self-hosted copy. Vercel builds from its connected branch automatically. Check the build logs for Node or dependency errors. If the dashboard cannot query the database, check the server credentials and project availability. For missing appcast requests, compare the registered names, bundle identifier and upstream URL with the client's actual request.
