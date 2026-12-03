<?php
// Self-check de haPetSummary: php api/ha.check.php (sin salida = OK)
require_once __DIR__ . '/ha.php';
ini_set('zend.assertions', '1');
ini_set('assert.exception', '1');

assert(haVaccineGroupKey('Rabies Vaccine', HA_DEFAULT_VACCINE_ALIASES) === 'rabies');
assert(haVaccineGroupKey('Distemper', HA_DEFAULT_VACCINE_ALIASES) === 'dhpp');
assert(haVaccineGroupKey('Coronavirus', HA_DEFAULT_VACCINE_ALIASES) === 'coronavirus');

$s = haPetSummary([
    'dog_info' => ['id' => '1', 'name' => 'Robi', 'species' => 'dog', 'breed' => 'Mix', 'color' => 'Brown',
                   'microchip' => '123', 'birth_date' => '2020-12-03', 'weight_kg' => '0'],
    'vaccines' => [
        // Rabia antigua caducada, pero el refuerzo nuevo la sustituye
        ['id' => 1, 'vaccine_name' => 'Rabies', 'vaccine_date' => '2023-01-01', 'next_due_date' => '2024-01-01', 'status' => 'completed'],
        ['id' => 2, 'vaccine_name' => 'Rabies vaccine', 'vaccine_date' => '2026-11-25', 'next_due_date' => '2026-12-20', 'status' => 'completed'],
        ['id' => 3, 'vaccine_name' => 'DHPP', 'vaccine_date' => '2024-01-01', 'next_due_date' => '2025-01-01', 'status' => 'completed'],
        ['id' => 4, 'vaccine_name' => 'Lepto', 'vaccine_date' => '2026-11-25', 'next_due_date' => '2027-11-25', 'status' => 'completed'],
    ],
    'weight_history' => [['weight_kg' => '20.5', 'measurement_date' => '2026-11-01']],
    'medications' => [['medication_name' => 'Apoquel', 'dosage' => '16mg', 'frequency_hours' => 24, 'status' => 'pending'],
                      ['medication_name' => 'Old', 'dosage' => '', 'frequency_hours' => 12, 'status' => 'completed']],
    'dewormings' => [['next_treatment_date' => '2026-11-01', 'treatment_date' => '2026-08-01', 'status' => 'pending']],
    'medical_reviews' => [['visit_date' => '2026-06-01', 'next_visit' => '2027-01-10', 'status' => 'completed']],
    'documents' => [[], []],
], 30, HA_DEFAULT_VACCINE_ALIASES, '2026-12-03');

assert($s['overdue_vaccines'] === 1);   // DHPP
assert($s['expiring_vaccines'] === 1);  // refuerzo de rabia
assert($s['next_vaccine'] === ['name' => 'DHPP', 'due_date' => '2025-01-01']);
assert($s['age_years'] === 6.0);
assert($s['weight_kg'] === 20.5 && $s['weight_date'] === '2026-11-01');
assert(count($s['active_medications']) === 1);
assert($s['overdue_dewormings'] === 1 && $s['next_deworming_date'] === '2026-11-01');
assert($s['next_vet_visit'] === '2027-01-10' && $s['last_vet_visit'] === '2026-06-01');
assert($s['documents_count'] === 2);
assert($s['pending_items'] === 4);      // 2 vacunas + 1 medicación + 1 desparasitación
