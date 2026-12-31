# VÉRION Alpha 0.1 — starter source

This is the first runnable foundation: Dashboard, Habits, four themes, local SQLite storage, and tab navigation.

## Create the Expo project

```bash
npx create-expo-app@latest verion --template tabs
cd verion
npm install expo-sqlite @react-native-async-storage/async-storage
```

Copy the `app/` and `src/` folders from this package into the project, replacing the template files when prompted.

Then start:

```bash
npx expo start
```

Open the project in Expo Go on Android by scanning the QR code, or use the development workflow available in your environment.

## Included
- Dashboard with habit summary
- Add, complete, and delete habits
- SQLite persistence on the device
- Cappuccino, Black, Dark, and White themes
- Theme preference persistence with AsyncStorage

## Notes
- This is an early Alpha. It intentionally does not include Supabase authentication or cloud sync yet.
- Do not put a Supabase `service_role` key in the mobile app. When we connect Supabase, the app will use a publishable/anon key with Row Level Security (RLS).
