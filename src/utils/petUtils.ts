import { Icon } from '@iconify/react';

// Date formatting utility
export const formatDate = (dateString: string, locale: string = 'en', dateFormat: string = 'dmySlash') => {
  if (!dateString || dateString.trim() === '') {
    return locale === 'en' ? 'Date not specified' : 'Fecha no especificada';
  }

  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    return locale === 'en' ? 'Invalid date' : 'Fecha inválida';
  }

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();

  switch (dateFormat) {
    case 'mdySlash': return `${month}/${day}/${year}`;
    case 'ymdDash': return `${year}-${month}-${day}`;
    case 'dmyDot': return `${day}.${month}.${year}`;
    case 'dmySlash':
    default: return `${day}/${month}/${year}`;
  }
};

// Format a Date object using the selected date format
export const formatDateObj = (date: Date, dateFormat: string = 'dmySlash') => {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();

  switch (dateFormat) {
    case 'mdySlash': return `${month}/${day}/${year}`;
    case 'ymdDash': return `${year}-${month}-${day}`;
    case 'dmyDot': return `${day}.${month}.${year}`;
    case 'dmySlash':
    default: return `${day}/${month}/${year}`;
  }
};

// Short date format for charts/compact displays
export const formatDateShort = (dateString: string, dateFormat: string = 'dmySlash') => {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');

  switch (dateFormat) {
    case 'mdySlash': return `${month}/${day}`;
    case 'ymdDash': return `${month}-${day}`;
    case 'dmyDot': return `${day}.${month}`;
    case 'dmySlash':
    default: return `${day}/${month}`;
  }
};

// Size text conversion
export const getSizeText = (size: string, t?: (key: string) => string) => {
  if (!t) {
    // Fallback for backwards compatibility
    switch (size) {
      case 'small': return 'Pequeño';
      case 'medium': return 'Mediano';
      case 'large': return 'Grande';
      case 'extra_large': return 'Extra Grande';
      default: return size;
    }
  }
  
  switch (size) {
    case 'small': return t('pets.small');
    case 'medium': return t('pets.medium');
    case 'large': return t('pets.large');
    case 'extra_large': return t('pets.large'); // Using 'large' as fallback for extra_large
    default: return size;
  }
};

// Vaccine status colors
export const getVaccineStatusColor = (status: string) => {
  switch (status) {
    case 'pending':
      return 'border-yellow-500/50 bg-yellow-900/10';
    case 'overdue':
      return 'border-red-500/50 bg-red-900/10';
    case 'completed':
    default:
      return 'border-green-500/50 bg-green-900/10';
  }
};

// Vaccine status badge data (JSX will be created in component)
export const getVaccineStatusBadgeData = (status: string) => {
  switch (status) {
    case 'pending':
      return {
        text: '⏳ Pendiente',
        className: 'px-3 py-1 bg-yellow-500/20 text-yellow-400 rounded-full text-xs font-bold border border-yellow-500/30'
      };
    case 'overdue':
      return {
        text: '⚠️ Vencida',
        className: 'px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-xs font-bold border border-red-500/30'
      };
    case 'completed':
    default:
      return {
        text: '✅ Aplicada',
        className: 'px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-xs font-bold border border-green-500/30'
      };
  }
};

// Species emoji helper
export const getSpeciesEmoji = (species?: string) => {
  switch (species) {
    case 'dog': return '🐕';
    case 'cat': return '🐱';
    case 'bird': return '🦅';
    case 'rabbit': return '🐰';
    case 'hamster': return '🐹';
    case 'fish': return '🐠';
    default: return '🐕'; // fallback por defecto
  }
};

// Gender text helper
export const getGenderText = (gender: string) => {
  return gender === 'male' ? 'Macho' : 'Hembra';
};

// Neutered text helper
export const getNeuteredText = (neutered: boolean) => {
  return neutered ? 'Sí' : 'No';
};

// Current user helper
export const getCurrentUser = (): string => {
  try {
    const userData = localStorage.getItem('user');
    if (userData) {
      const user = JSON.parse(userData);
      return user.name || user.username || 'Usuario';
    }
  } catch (e) {
    console.log('Error parsing user data:', e);
  }
  return 'Usuario';
};

// Weight record helper for deworming/medication
export const addWeightRecord = async (petId: string, weight: number, date: string, notes: string) => {
  try {
    const currentUser = getCurrentUser();
    const token = localStorage.getItem('authToken');

    const headers: HeadersInit = {
      'Content-Type': 'application/json'
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const weightResponse = await fetch(`/api/pets/${petId}/weight`, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify({
        weight_kg: weight,
        measurement_date: date,
        notes: notes,
        added_by_user: currentUser
      })
    });

    if (!weightResponse.ok) {
      console.log('Warning: No se pudo guardar el registro de peso');
    }
  } catch (weightError) {
    console.log('Error al guardar registro de peso:', weightError);
  }
};
// Suma años a una fecha YYYY-MM-DD. UTC evita desfases de zona horaria; 29-feb pasa a 1-mar en años no bisiestos
export const addYears = (date: string, years: number) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y + years, m - 1, d)).toISOString().split('T')[0];
};

// Alias de vacunas por defecto (editables en Configuración): "Nombre = alias, alias" por línea
export const DEFAULT_VACCINE_ALIASES = [
  'Rabies = rabia, tollwut',
  'DHPP = distemper, da2pp, dapp, dhp, dhlpp, moquillo, staupe',
  'Leptospirosis = lepto, l4',
  'Bordetella = kennel cough, tos de las perreras, zwingerhusten',
  'Canine influenza = civ, dog flu',
  'Lyme = borreliosis',
  'FVRCP = feline distemper, panleukopenia',
  'FeLV = feline leukemia'
].join('\n');

// Ignora mayúsculas, signos y la palabra "vacuna" en cualquier idioma: "Rabies Vaccine" == "rabies"
const normalizeVaccineName = (name: string) =>
  (name || '').toLowerCase().replace(/\b(vaccine|vaccination|vacuna|impfung|impfstoff)\b/g, '').replace(/[^a-z0-9áéíóúñäöüß]+/g, ' ').trim();

// Clave de grupo de una vacuna: el nombre canónico si coincide con algún alias, si no su nombre normalizado
export const getVaccineGroupKey = (name: string, aliasText: string = DEFAULT_VACCINE_ALIASES) => {
  const normalized = normalizeVaccineName(name);
  for (const line of aliasText.split('\n')) {
    const [canonical, aliases = ''] = line.split('=');
    const names = [canonical, ...aliases.split(',')].map(normalizeVaccineName).filter(Boolean);
    if (names.includes(normalized)) return names[0];
  }
  return normalized;
};

// Agrupa los registros por vacuna: la dosis más reciente primero y las anteriores en `earlier`
export const groupVaccines = (vaccines: any[] = [], aliasText?: string) => {
  const groups = new Map<string, any[]>();
  for (const v of vaccines) {
    const key = getVaccineGroupKey(v.vaccine_name, aliasText);
    groups.set(key, [...(groups.get(key) || []), v]);
  }
  return [...groups.values()]
    .map(records => {
      const [latest, ...earlier] = [...records].sort((a, b) => (b.vaccine_date || '').localeCompare(a.vaccine_date || ''));
      return { latest, earlier };
    })
    .sort((a, b) => (b.latest.vaccine_date || '').localeCompare(a.latest.vaccine_date || ''));
};

// Caducidad de vacunas: solo cuenta la dosis más reciente de cada grupo (un refuerzo sustituye al anterior)
export const getVaccineExpiry = (vaccines: any[] = [], reminderDays: number, aliasText?: string) => {
  const latest = groupVaccines(vaccines, aliasText).map(g => g.latest);
  const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD en hora local
  const [y, m, d] = today.split('-').map(Number);
  const soonLimit = new Date(Date.UTC(y, m - 1, d + reminderDays)).toISOString().split('T')[0];
  const current = latest.filter(v => v.next_due_date);
  return {
    expired: current.filter(v => v.next_due_date < today),
    expiringSoon: reminderDays > 0 ? current.filter(v => v.next_due_date >= today && v.next_due_date <= soonLimit) : []
  };
};
