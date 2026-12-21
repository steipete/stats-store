# Register an app

For the hosted service, [email Peter](mailto:peter@steipete.me) with the app name, bundle identifier and stable appcast URL. For a self-hosted deployment, add a row to `public.apps` in the Supabase Table Editor.

| Column              | Value                                                                       |
| ------------------- | --------------------------------------------------------------------------- |
| `name`              | Unique dashboard name, such as `ExampleApp`.                                |
| `bundle_identifier` | Exact, case-sensitive identifier, such as `com.example.app`.                |
| `display_name`      | Sparkle name, such as `Example App`, if it differs from the dashboard name. |
| `appcast_base_url`  | Upstream stable feed, folder or GitHub repository. Required for the proxy.  |

Use a separate row for each bundle identifier. Check that each Sparkle name identifies only one app across both name columns. Sparkle can send just a User-Agent without the bundle identifier. Registration selects the app for a report and does not authenticate the sender.

Set `SUFeedURL` to `https://stats.store/api/v1/appcast/appcast.xml` or its equivalent on your own host. See the [proxy guide](APPCAST_PROXY.md) for channel mapping and troubleshooting. Custom JSON clients use [direct ingest](SPARKLE_INTEGRATION.md).
