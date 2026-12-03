import { getVaccineExpiry } from './petUtils.ts';
const today = new Date().toLocaleDateString('en-CA');
const shift = (days: number) => { const [y, m, d] = today.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + days)).toISOString().split('T')[0]; };
const vs = [
  { id: 1, vaccine_name: 'Rabies', vaccine_date: shift(-800), next_due_date: shift(-70), status: 'completed' }, // superseded by id 2
  { id: 2, vaccine_name: 'rabies ', vaccine_date: shift(-60), next_due_date: shift(20), status: 'completed' },  // expiring soon
  { id: 3, vaccine_name: 'DHPP', vaccine_date: shift(-400), next_due_date: shift(-5), status: 'completed' },     // expired
  { id: 4, vaccine_name: 'Lepto', vaccine_date: shift(-10), next_due_date: shift(355), status: 'completed' },    // fine
  { id: 5, vaccine_name: 'Bordetella', vaccine_date: shift(-10) },                                               // no due date
];
const ids = (a: any[]) => a.map(v => v.id).join(',');
let r = getVaccineExpiry(vs, 30);
console.assert(ids(r.expired) === '3', 'expired ' + ids(r.expired));
console.assert(ids(r.expiringSoon) === '2', 'soon ' + ids(r.expiringSoon));
r = getVaccineExpiry(vs, 10);
console.assert(ids(r.expiringSoon) === '', 'soon10 ' + ids(r.expiringSoon));
r = getVaccineExpiry(vs, 0);
console.assert(ids(r.expiringSoon) === '' && ids(r.expired) === '3', 'off');
console.log('getVaccineExpiry ok');

// Alias: nombres distintos de la misma vacuna se agrupan
import { getVaccineGroupKey, groupVaccines } from './petUtils.ts';
console.assert(getVaccineGroupKey('Rabies vaccine') === getVaccineGroupKey('RABIES'), 'rabies vaccine');
console.assert(getVaccineGroupKey('Distemper') === getVaccineGroupKey('DHPP'), 'distemper');
console.assert(getVaccineGroupKey('DA2PP Vaccination') === 'dhpp', 'da2pp');
console.assert(getVaccineGroupKey('Lepto') !== getVaccineGroupKey('DHPP'), 'lepto separate');
console.assert(getVaccineGroupKey('Foo') === 'foo', 'unknown passthrough');
console.assert(getVaccineGroupKey('Foo', 'Bar = foo') === 'bar', 'custom alias');
const g = groupVaccines([
  { id: 1, vaccine_name: 'Rabies', vaccine_date: '2024-01-01' },
  { id: 2, vaccine_name: 'Rabies vaccine', vaccine_date: '2026-01-01' },
  { id: 3, vaccine_name: 'Distemper', vaccine_date: '2025-01-01' },
  { id: 4, vaccine_name: 'DHPP', vaccine_date: '2025-06-01' },
]);
console.assert(g.length === 2 && g[0].latest.id === 2 && g[0].earlier[0].id === 1 && g[1].latest.id === 4 && g[1].earlier[0].id === 3, 'groups ' + JSON.stringify(g));
const exp = getVaccineExpiry([
  { id: 1, vaccine_name: 'Distemper', vaccine_date: shift(-800), next_due_date: shift(-30) },
  { id: 2, vaccine_name: 'DHPP', vaccine_date: shift(-10), next_due_date: shift(1000) },
], 30);
console.assert(exp.expired.length === 0, 'alias supersedes');
console.log('vaccine aliases ok');
