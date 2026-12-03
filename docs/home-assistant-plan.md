# Plan: expose RobiPet data to Home Assistant

Status: steps 1 to 4 built (`api/ha.php`, README "Home Assistant" section). "Later" items not built.

## Problem

All API routes need a JWT from `/api/login`, and it expires after 24h (`api/jwt.php:48`).
Home Assistant can't log in by itself every day, so it needs a separate long-lived token.
Pet data is also spread across 6+ endpoints, which means too many REST sensors.

## Steps

1. **Read-only token** (about 30 min)
   - New env var `HA_API_TOKEN` in `docker-compose.yml` (long random string).
   - In `api/index.php`, before the `JWT::verifyAuth` check: if the path starts with `ha/`,
     the method is `GET` and the token matches `HA_API_TOKEN` (`hash_equals`), allow the request.
   - The token works only on `ha/*` GET routes. It can't write or reach users/settings/export.
   - If `HA_API_TOKEN` is unset, the `ha/*` routes return 404 (feature off by default).

2. **One summary endpoint: `GET /api/ha/summary`** (about 1 to 2 h)
   - Reuses `Database::getPetComplete()` for each pet. Returns one flat object per pet:
     - `id, name, species, breed, color, microchip, birth_date, age_years`
     - `weight_kg` (latest) and `weight_date`
     - `next_vaccine` (name and due date), `overdue_vaccines` (count)
     - `next_deworming_date`, `overdue_dewormings`
     - `active_medications` (list of name, dosage, frequency_hours)
     - `next_vet_visit`, `last_vet_visit`
     - `documents_count`
   - Overdue logic: the same rules the UI already uses for `AlertBanner` and `PendingItemsModal`.
     Move them to PHP once so HA and the UI agree.

3. **Home Assistant side: plain YAML, no custom integration** (about 30 min)
   ```yaml
   rest:
     - resource: http://robipet:8081/api/ha/summary
       headers:
         Authorization: !secret robipet_token
       scan_interval: 900
       sensor:
         - name: "Robi next vaccine"
           value_template: "{{ value_json.pets[0].next_vaccine.due_date }}"
           device_class: timestamp
           json_attributes_path: "$.pets[0]"
           json_attributes: [weight_kg, overdue_vaccines, active_medications, microchip]
         - name: "Robi weight"
           value_template: "{{ value_json.pets[0].weight_kg }}"
           unit_of_measurement: kg
   ```
   - Automations then work for free, for example a notification when `overdue_vaccines > 0`.

4. **Docs** (15 min): a README section that covers the env var, the YAML block and a security note
   (keep the token in `secrets.yaml` and don't expose RobiPet publicly without a reverse proxy).

## Later (only if needed)

- Writes from HA (for example logging a weight from a smart scale): add `POST /api/ha/weight` behind
  a second, separate token scope.
- HACS custom integration with auto-discovered devices per pet. Build it only if the YAML becomes painful
  with many pets.
- MQTT discovery push instead of polling. Not needed at a 15 min refresh.

## Total

About half a day for steps 1 to 4.
