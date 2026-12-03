# Home Assistant integration

Status: built (steps 1 to 4). The "Later" items are not built.
User setup lives in the README "Home Assistant" section; this file is the design record.

## Problem

All API routes need a JWT from `/api/login`, and it expires after 24h (`api/jwt.php:48`).
Home Assistant can't log in by itself every day, so it needs a separate long-lived token.
Pet data is also spread across 6+ endpoints, which means too many REST sensors.

## What was built

1. **Read-only token** (`api/index.php`, before the JWT check)
   - Env var `HA_API_TOKEN` (in `.env`, passed through `docker-compose.yml`).
   - Paths starting with `ha/` are handled only here and never reach the JWT routes:
     - `HA_API_TOKEN` unset: 404 (feature off by default).
     - Not `GET`, or the bearer token doesn't match (`hash_equals`): 401.
   - The HA token is rejected on every other route, so it can't write or reach users, settings or exports.

2. **One summary endpoint: `GET /api/ha/summary`** (`api/ha.php`)
   - Uses `Database::getPetComplete()` per pet and returns `{updated_at, pets: [...]}` with one flat object per pet:
     - `id, name, species, breed, color, microchip, birth_date, age_years`
     - `weight_kg` (latest record, else the pet's weight) and `weight_date`
     - `next_vaccine` `{name, due_date}` (soonest due date, may be in the past), `overdue_vaccines`, `expiring_vaccines`
     - `next_deworming_date`, `overdue_dewormings` (pending dewormings only)
     - `active_medications` `[{name, dosage, frequency_hours}]` (status `pending`)
     - `next_vet_visit` (earliest future visit or `next_visit`), `last_vet_visit`
     - `documents_count`
     - `pending_items`: the same number as the app's pending badge
   - Same rules as the UI (`getVaccineExpiry` in `src/utils/petUtils.ts`, `HomeView`):
     only the latest dose of each vaccine group counts, the reminder window comes from the
     `vaccineReminderDays` setting (default 30) and groups from `vaccineAliases`.
     `HA_DEFAULT_VACCINE_ALIASES` in `api/ha.php` must stay in sync with `DEFAULT_VACCINE_ALIASES`.
   - "Today" uses the `TZ` env var (`api/config.php`, default UTC). Set it to match the browser's
     time zone, or a due date can flip a few hours earlier or later than in the app.
   - Self-check: `php api/ha.check.php` (runs in CI, excluded from the image by `.dockerignore`).

3. **Home Assistant side: plain `rest:` YAML, no custom integration.** See the README for the block.
   Automations work from the sensors, for example a notification when `overdue_vaccines > 0`.

4. **Docs**: README "Home Assistant" section (env var, `secrets.yaml`, YAML block, field list, security note).

## Later (only if needed)

- Writes from HA (for example logging a weight from a smart scale): add `POST /api/ha/weight` behind
  a second, separate token scope.
- HACS custom integration with auto-discovered devices per pet. Build it only if the YAML becomes painful
  with many pets.
- MQTT discovery push instead of polling. Not needed at a 15 min refresh.
