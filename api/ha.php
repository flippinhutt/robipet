<?php
// Resumen de solo lectura para Home Assistant (GET /api/ha/summary con HA_API_TOKEN)

// Mantener sincronizado con DEFAULT_VACCINE_ALIASES en src/utils/petUtils.ts
const HA_DEFAULT_VACCINE_ALIASES = "Rabies = rabia, tollwut\n"
    . "DHPP = distemper, da2pp, dapp, dhp, dhlpp, moquillo, staupe\n"
    . "Leptospirosis = lepto, l4\n"
    . "Bordetella = kennel cough, tos de las perreras, zwingerhusten\n"
    . "Canine influenza = civ, dog flu\n"
    . "Lyme = borreliosis\n"
    . "FVRCP = feline distemper, panleukopenia\n"
    . "FeLV = feline leukemia";

// Igual que normalizeVaccineName en petUtils.ts
function haNormalizeVaccineName($name) {
    $name = mb_strtolower((string)$name);
    $name = preg_replace('/\b(vaccine|vaccination|vacuna|impfung|impfstoff)\b/u', '', $name);
    return trim(preg_replace('/[^a-z0-9áéíóúñäöüß]+/u', ' ', $name));
}

function haVaccineGroupKey($name, $aliasText) {
    $normalized = haNormalizeVaccineName($name);
    foreach (explode("\n", $aliasText) as $line) {
        $parts = explode('=', $line, 2);
        $names = array_values(array_filter(array_map('haNormalizeVaccineName', array_merge([$parts[0]], explode(',', $parts[1] ?? '')))));
        if (in_array($normalized, $names, true)) return $names[0];
    }
    return $normalized;
}

// Un objeto plano por mascota. Mismas reglas que HomeView/PendingItemsModal para que HA y la UI coincidan.
function haPetSummary($complete, $reminderDays, $aliasText, $today) {
    $pet = $complete['dog_info'];
    $soonLimit = date('Y-m-d', strtotime("$today +$reminderDays days"));

    // Solo la dosis más reciente de cada vacuna cuenta para la caducidad
    $latestVaccines = [];
    foreach ($complete['vaccines'] as $v) {
        $key = haVaccineGroupKey($v['vaccine_name'], $aliasText);
        if (!isset($latestVaccines[$key]) || strcmp($v['vaccine_date'] ?? '', $latestVaccines[$key]['vaccine_date'] ?? '') > 0) {
            $latestVaccines[$key] = $v;
        }
    }
    $expired = $expiring = [];
    $nextVaccine = null;
    foreach ($latestVaccines as $v) {
        $due = $v['next_due_date'] ?? '';
        if (!$due) continue;
        if ($due < $today) $expired[] = $v;
        elseif ($reminderDays > 0 && $due <= $soonLimit) $expiring[] = $v;
        if (!$nextVaccine || $due < $nextVaccine['due_date']) $nextVaccine = ['name' => $v['vaccine_name'], 'due_date' => $due];
    }
    $attentionIds = array_column(array_merge(
        array_filter($complete['vaccines'], fn($v) => ($v['status'] ?? 'pending') === 'pending'), $expired, $expiring
    ), 'id');

    $pendingMeds = array_filter($complete['medications'], fn($m) => ($m['status'] ?? 'pending') === 'pending');
    $pendingDewormings = array_filter($complete['dewormings'], fn($d) => ($d['status'] ?? 'pending') === 'pending');
    $pendingReviews = array_filter($complete['medical_reviews'], fn($r) => ($r['status'] ?? 'completed') === 'pending');

    $dewormDates = array_filter(array_map(fn($d) => $d['next_treatment_date'] ?: $d['treatment_date'], $pendingDewormings));
    $upcomingVisits = array_filter(array_merge(
        array_column($complete['medical_reviews'], 'visit_date'), array_column($complete['medical_reviews'], 'next_visit')
    ), fn($d) => $d && $d >= $today);
    $pastVisits = array_filter(array_column($complete['medical_reviews'], 'visit_date'), fn($d) => $d && $d <= $today);

    $weight = $complete['weight_history'][0] ?? null; // ordenado por fecha DESC
    $age = $pet['birth_date'] ? (new DateTime($pet['birth_date']))->diff(new DateTime($today)) : null;

    return [
        'id' => (int)$pet['id'],
        'name' => $pet['name'],
        'species' => $pet['species'] ?? 'dog',
        'breed' => $pet['breed'],
        'color' => $pet['color'],
        'microchip' => $pet['microchip'],
        'birth_date' => $pet['birth_date'],
        'age_years' => $age ? round($age->days / 365.25, 1) : null,
        'weight_kg' => $weight ? (float)$weight['weight_kg'] : ((float)$pet['weight_kg'] ?: null),
        'weight_date' => $weight['measurement_date'] ?? null,
        'next_vaccine' => $nextVaccine,
        'overdue_vaccines' => count($expired),
        'expiring_vaccines' => count($expiring),
        'next_deworming_date' => $dewormDates ? min($dewormDates) : null,
        'overdue_dewormings' => count(array_filter($dewormDates, fn($d) => $d < $today)),
        'active_medications' => array_values(array_map(fn($m) => [
            'name' => $m['medication_name'], 'dosage' => $m['dosage'], 'frequency_hours' => $m['frequency_hours']
        ], $pendingMeds)),
        'next_vet_visit' => $upcomingVisits ? min($upcomingVisits) : null,
        'last_vet_visit' => $pastVisits ? max($pastVisits) : null,
        'documents_count' => count($complete['documents']),
        'pending_items' => count(array_unique($attentionIds)) + count($pendingMeds) + count($pendingDewormings) + count($pendingReviews),
    ];
}

function haSummary($database) {
    $days = $database->getSetting('vaccineReminderDays');
    $reminderDays = is_numeric($days) ? (int)$days : 30;
    $aliases = $database->getSetting('vaccineAliases') ?? HA_DEFAULT_VACCINE_ALIASES;
    $today = date('Y-m-d');
    $pets = [];
    foreach ($database->getAllPets() as $pet) {
        $complete = $database->getPetComplete($pet['id']);
        if ($complete) $pets[] = haPetSummary($complete, $reminderDays, $aliases, $today);
    }
    return ['updated_at' => date('c'), 'pets' => $pets];
}
