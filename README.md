# Pendura

A driving instructor in the pocket of whoever sits next to the learner. See `PENDURA.md` for the
full product spec and `CLAUDE.md` for the working rules.

## Layout

```
apps/mobile/        Expo SDK 58 app (Expo Router, React Query, Zustand, Reanimated, MapLibre)
packages/shared/    Domain logic shared with the backend: readiness, exam date, mock outcome, geo
supabase/           Local Supabase project: migrations with RLS (validated), config
data/exam-centers/  Curated exam-centre GeoJSON — placeholders until instructors validate them
```

The mobile app is **offline-first**: everything is stored in SQLite on the device. Without
Supabase config it runs local-only (no account); sync and auth plug in once the project exists.

## Run

```bash
npm install
cd apps/mobile
cp .env.example .env          # optional: Supabase URL + anon key
npx expo run:ios              # development build (Expo Go is not supported)
```

## Checks

```bash
npm run check                         # tsc + lint + Jest, every workspace
cd apps/mobile && ./.maestro/run-all.sh   # Maestro E2E on the booted simulator
```

`run-all.sh` runs onboarding → tabs → session → mock exam → language → moving-car lock.
Set `DEVICE=<udid>` when several simulators are booted. Screenshots land in `~/.maestro/tests/`.

## Languages

European Portuguese and English. The app follows the phone's language (anything other than
English falls back to pt-PT) and can be switched in Profile → Language or on the welcome screen.
