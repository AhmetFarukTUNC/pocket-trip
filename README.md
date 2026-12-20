# Pocket Trip

Pocket Trip is an Expo / React Native app for planning trips, viewing stops on a map, and tracking travel budgets.

## Features

- Create an account and sign in with email and password
- Create, edit, and delete trips and itinerary stops
- Track trip budgets, currencies, and expenses
- Keep each user's trip data separate and sync it with Supabase
- View trip stops on an in-app map
- Get city locations and place suggestions from OpenStreetMap services
- Turkish and English interface

## Tech Stack

- React Native and Expo
- TypeScript
- Supabase Auth and PostgreSQL
- Supabase Row Level Security (RLS)
- Expo SQLite and Expo SecureStore
- `react-native-maps`
- OpenStreetMap Nominatim and Photon

Trip and stop data is stored in Supabase's `user_trip_data` table. Trip budgets and expenses are stored separately in `user_trip_budgets`. Row-level security protects data by authenticated user. The app does not have a separate Node.js API server; Node.js is required to run the Expo development tools.

## Requirements

- Node.js 22 or later
- npm
- Expo Go or a suitable Android/iOS development environment
- A Supabase project

## Setup

Open a terminal in the project folder and install dependencies:

```powershell
npm install
```

Copy `.env.example` to `.env` and add your Supabase project settings:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-publishable-or-anon-key
```

In the Supabase dashboard's **SQL Editor**, run the full [`supabase/schema.sql`](./supabase/schema.sql) script. It creates the user-scoped access policies and trip budgets table.

Start Expo:

```powershell
npm run start
```

To start on Android, iOS, or web:

```powershell
npm run android
npm run ios
npm run web
```

After changing `.env`, restart Expo with its cache cleared:

```powershell
npx expo start --clear
```

## Security

- `.env` is excluded by Git. Do not add real keys to Git.
- Only the Supabase **publishable/anon** key should be used in the mobile app.
- Never put Supabase `secret` or `service_role` keys in the mobile app or on GitHub.
- `.env.example` contains placeholders only; keep real project settings in `.env`.

## Place Suggestions and Maps

City coordinates are fetched from Nominatim, and place suggestions are fetched from Photon/OpenStreetMap. These services require an internet connection; the coverage and availability of results depend on the underlying map data. Provide attribution to OpenStreetMap contributors when using map and location data.

## App Screenshots

### Account and Home

<table cellpadding="12" cellspacing="12">
  <tr>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-01-39-09_f73b71075b1de7323614b647fe394240.jpg" alt="Create account screen" width="220" /><br /><br /><sub>Create an account with a username, email, and password.</sub><br /><br /></td>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-02-34-21_f73b71075b1de7323614b647fe394240.jpg" alt="Sign-in screen" width="220" /><br /><br /><sub>Sign in to sync trips with the account.</sub><br /><br /></td>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-04-48-81_f73b71075b1de7323614b647fe394240.jpg" alt="Empty home screen in English" width="220" /><br /><br /><sub>Empty home screen with the English interface.</sub><br /><br /></td>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-04-55-72_f73b71075b1de7323614b647fe394240.jpg" alt="Empty home screen in Turkish" width="220" /><br /><br /><sub>Empty home screen with the Turkish interface.</sub><br /><br /></td>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-05-02-86_f73b71075b1de7323614b647fe394240.jpg" alt="Turkish home screen with language toggle" width="220" /><br /><br /><sub>Turkish home screen and language toggle.</sub><br /><br /></td>
  </tr>
</table>

### Creating a Trip

<table cellpadding="12" cellspacing="12">
  <tr>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-06-42-09_f73b71075b1de7323614b647fe394240.jpg" alt="New trip form" width="220" /><br /><br /><sub>Enter the destination and trip dates.</sub><br /><br /></td>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-06-29-13_f73b71075b1de7323614b647fe394240.jpg" alt="Trip date picker" width="220" /><br /><br /><sub>Select travel dates for a new trip.</sub><br /><br /></td>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-06-53-55_f73b71075b1de7323614b647fe394240.jpg" alt="Trip card on the home screen" width="220" /><br /><br /><sub>A newly created trip on the home screen.</sub><br /><br /></td>
  </tr>
</table>

### Trip Budget and Expenses

<table cellpadding="12" cellspacing="12">
  <tr>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-07-18-44_f73b71075b1de7323614b647fe394240.jpg" alt="Trip budget page before a budget is set" width="220" /><br /><br /><sub>Budget page before setting a trip budget.</sub><br /><br /></td>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-07-38-13_f73b71075b1de7323614b647fe394240.jpg" alt="Budget and currency form" width="220" /><br /><br /><sub>Set a budget and choose its currency.</sub><br /><br /></td>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-08-15-88_f73b71075b1de7323614b647fe394240.jpg" alt="Saved trip budget" width="220" /><br /><br /><sub>Budget overview with the remaining balance.</sub><br /><br /></td>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-08-40-29_f73b71075b1de7323614b647fe394240.jpg" alt="Add expense form" width="220" /><br /><br /><sub>Add an expense, category, and date.</sub><br /><br /></td>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-08-48-27_f73b71075b1de7323614b647fe394240.jpg" alt="Budget overview with a saved expense" width="220" /><br /><br /><sub>Expense reflected in the budget and category totals.</sub><br /><br /></td>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-08-59-95_f73b71075b1de7323614b647fe394240.jpg" alt="Budget summary on the home screen" width="220" /><br /><br /><sub>Trip budget summary displayed on the home screen.</sub><br /><br /></td>
  </tr>
</table>

### Maps and Place Suggestions

<table cellpadding="12" cellspacing="12">
  <tr>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-09-29-21_f73b71075b1de7323614b647fe394240.jpg" alt="Place suggestions loading" width="220" /><br /><br /><sub>Searching OpenStreetMap for nearby places.</sub><br /><br /></td>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-09-18-03_f73b71075b1de7323614b647fe394240.jpg" alt="City map before adding itinerary stops" width="220" /><br /><br /><sub>City map when no stops have coordinates yet.</sub><br /><br /></td>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-09-34-59_f73b71075b1de7323614b647fe394240.jpg" alt="Place suggestions list" width="220" /><br /><br /><sub>Suggested attractions with an option to add them.</sub><br /><br /></td>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-09-46-35_f73b71075b1de7323614b647fe394240.jpg" alt="Place suggestions with added items" width="220" /><br /><br /><sub>Suggestions show which places are already in the itinerary.</sub><br /><br /></td>
  </tr>
</table>

### Itinerary

<table cellpadding="12" cellspacing="12">
  <tr>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-10-04-21_f73b71075b1de7323614b647fe394240.jpg" alt="Trip itinerary timeline" width="220" /><br /><br /><sub>Scheduled stops shown in the trip timeline.</sub><br /><br /></td>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-10-14-10_f73b71075b1de7323614b647fe394240.jpg" alt="Add an itinerary stop" width="220" /><br /><br /><sub>Start adding a stop to the daily plan.</sub><br /><br /></td>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-11-09-59_f73b71075b1de7323614b647fe394240.jpg" alt="Entering itinerary stop details" width="220" /><br /><br /><sub>Enter a stop name, location, and category.</sub><br /><br /></td>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-12-12-10_f73b71075b1de7323614b647fe394240.jpg" alt="Completed itinerary stop form" width="220" /><br /><br /><sub>Review the stop details before saving.</sub><br /><br /></td>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="İMAGES/Screenshot_2026-12-20-23-12-25-53_f73b71075b1de7323614b647fe394240.jpg" alt="Itinerary with saved stops" width="220" /><br /><br /><sub>Trip timeline after adding itinerary stops.</sub><br /><br /></td>
  </tr>
</table>
