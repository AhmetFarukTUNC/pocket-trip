# Supabase setup

1. Create a Supabase project.
2. In the project's SQL Editor, run the latest `supabase/schema.sql` (rerun it after app schema updates).
3. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` from the project's API settings.
4. Restart Expo with its cache cleared after changing `.env`.

The app fetches city coordinates and OpenStreetMap-based place suggestions directly from the public OpenStreetMap services. It uses Supabase Auth for email/password sign-in and stores the username in the authenticated user's metadata. Trip data is stored in `user_trip_data`; budgets, currencies, and expenses are stored separately in `user_trip_budgets`, with row-level security scoped to the signed-in user. On first load after the schema update, existing budget fields embedded in trip snapshots are migrated into the budget table. New accounts start empty and never import trips from the shared legacy device database; existing account-scoped local data is still synced to that account.

Never put a Supabase service-role key in the mobile app. The public anon/publishable key is intended for client apps and relies on the table's row-level security policies.
