import { useEffect, useState } from 'react';
import { Icon } from '@iconify/react';
import { useTranslation } from '../../hooks/useTranslation';
import { petApi } from '../../services/petApi';
import { addYears, getVaccineGroupKey } from '../../utils/petUtils';

interface Proposal {
  type: 'pet' | 'weights' | 'vaccines' | 'dewormings' | 'medications' | 'medical_reviews';
  field?: 'color' | 'microchip' | 'birth_date';
  current?: string | null;
  value?: string;
  data?: Record<string, any>;
}

interface AiSuggestionsReviewProps {
  petId: string;
  documentId: number;
  dogInfo: any;
  existingVaccines: any[];
  vaccineAliases: string;
  onDone: (applied: boolean) => void;
  onError: (message: string) => void;
}

const typeTitleKey: Record<Proposal['type'], string> = {
  pet: 'portfolio.basicInfo.title',
  weights: 'portfolio.weight.title',
  vaccines: 'portfolio.vaccines.title',
  dewormings: 'portfolio.dewormings.title',
  medications: 'portfolio.medications.title',
  medical_reviews: 'portfolio.medicalReviews.title'
};

const petFieldKey = {
  color: 'home.basicInfo.color',
  microchip: 'home.physicalData.microchip',
  birth_date: 'home.basicInfo.birthDate'
};

const today = new Date().toISOString().split('T')[0];
const statusFor = (date?: string) => (date && date <= today ? 'completed' : 'pending');

// Guarda una propuesta aprobada usando los endpoints existentes
function saveRecord(petId: string, p: Proposal) {
  const d = p.data || {};
  switch (p.type) {
    case 'weights': return petApi.createWeight(petId, { ...d, notes: '' });
    case 'vaccines': return petApi.createVaccine(petId, { ...d, status: statusFor(d.vaccine_date) });
    case 'dewormings': return petApi.createDeworming(petId, { next_treatment_date: null, ...d, status: statusFor(d.treatment_date) });
    case 'medications': return petApi.createMedication(petId, { ...d, status: statusFor(d.end_date || '9999') });
    case 'medical_reviews': return petApi.createMedicalReview(petId, d);
    default: throw new Error(`Unknown proposal type ${p.type}`);
  }
}

export default function AiSuggestionsReview({ petId, documentId, dogInfo, existingVaccines, vaccineAliases, onDone, onError }: AiSuggestionsReviewProps) {
  const { t } = useTranslation();
  const [proposals, setProposals] = useState<Proposal[] | null>(null);
  const [approved, setApproved] = useState<Set<number>>(new Set());
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    petApi.analyzeDocument(petId, documentId).then(result => {
      if (!result.success) {
        onError(`${t('portfolio.aiReview.error')}: ${result.message}`);
        onDone(false);
      } else if (!result.data?.enabled) {
        onDone(false); // AI no configurada: no hacer nada
      } else {
        // Evitar duplicados: descartar vacunas ya registradas (misma vacuna según alias y misma fecha)
        const existing = new Set(existingVaccines.map(v => `${getVaccineGroupKey(v.vaccine_name, vaccineAliases)}|${v.vaccine_date}`));
        setProposals(result.data.proposals.filter((p: Proposal) =>
          p.type !== 'vaccines' || !existing.has(`${getVaccineGroupKey(p.data!.vaccine_name, vaccineAliases)}|${p.data!.vaccine_date}`)
        ));
      }
    });
  }, [petId, documentId]);

  const toggle = (i: number) => {
    const next = new Set(approved);
    next.has(i) ? next.delete(i) : next.add(i);
    setApproved(next);
  };

  const setDueDate = (i: number, years: number) => {
    setProposals(prev => prev && prev.map((p, j) =>
      j === i ? { ...p, data: { ...p.data, next_due_date: addYears(p.data!.vaccine_date, years) } } : p
    ));
  };

  const handleApply = async () => {
    if (!proposals) return;
    setApplying(true);
    try {
      const chosen = proposals.filter((_, i) => approved.has(i));
      const petChanges = Object.fromEntries(chosen.filter(p => p.type === 'pet').map(p => [p.field, p.value]));
      if (Object.keys(petChanges).length > 0) {
        // updatePet sobrescribe todas las columnas: enviar el perfil completo con solo los campos aprobados cambiados
        const res = await petApi.updatePet(petId, { ...dogInfo, ...petChanges });
        if (!res.success) throw new Error(res.message);
      }
      for (const p of chosen.filter(p => p.type !== 'pet')) {
        const res = await saveRecord(petId, p);
        if (!res.success) throw new Error(res.message);
      }
      onDone(true);
    } catch (error) {
      onError(`${t('portfolio.aiReview.error')}: ${error instanceof Error ? error.message : ''}`);
      onDone(true); // algunos cambios pueden haberse guardado: refrescar
    }
  };

  if (!proposals) {
    return (
      <div className="flex items-center justify-center gap-3 py-10 text-slate-300">
        <Icon icon="mdi:loading" className="w-6 h-6 animate-spin text-cyan-400" />
        <span>{t('portfolio.aiReview.analyzing')}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {proposals.length === 0 ? (
        <p className="text-slate-300 text-center py-6">{t('portfolio.aiReview.noSuggestions')}</p>
      ) : (
        <>
          <p className="text-slate-300 text-sm">{t('portfolio.aiReview.instructions')}</p>
          <ul className="space-y-2">
            {proposals.map((p, i) => (
              <li key={i}>
                <label className="flex items-start gap-3 p-3 bg-slate-700/50 border border-slate-600/50 rounded-xl cursor-pointer hover:border-cyan-400/50">
                  <input
                    type="checkbox"
                    checked={approved.has(i)}
                    onChange={() => toggle(i)}
                    className="mt-1 w-4 h-4 accent-cyan-500"
                  />
                  <div className="min-w-0 text-sm">
                    <p className="text-cyan-400 font-medium">
                      {t(typeTitleKey[p.type])}{p.field && ` · ${t(petFieldKey[p.field])}`}
                    </p>
                    {p.type === 'pet' ? (
                      <p className="text-white break-words">
                        <span className="text-slate-400 line-through">{p.current || '-'}</span>
                        {' → '}
                        <span className="font-medium">{p.value}</span>
                      </p>
                    ) : (
                      <p className="text-white break-words">
                        {Object.entries(p.data || {}).filter(([, v]) => v !== '' && v != null).map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v}`).join(' · ')}
                      </p>
                    )}
                    {p.type === 'vaccines' && (
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-slate-400">{t('portfolio.vaccines.nextDueDate')}:</span>
                        {[1, 3].map(years => (
                          <button
                            key={years}
                            type="button"
                            onClick={(e) => { e.preventDefault(); setDueDate(i, years); }}
                            className="px-3 py-1 bg-slate-800 border border-slate-600/50 hover:border-cyan-400/50 hover:text-cyan-300 rounded-lg text-white text-xs transition-all"
                          >
                            {t(years === 1 ? 'portfolio.vaccines.oneYear' : 'portfolio.vaccines.threeYears')}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </label>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="flex gap-3 pt-4 border-t border-slate-700/50">
        {proposals.length > 0 && (
          <button
            onClick={handleApply}
            disabled={applying || approved.size === 0}
            className="flex-1 px-5 py-3 bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-white font-medium rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <Icon icon={applying ? 'mdi:loading' : 'mdi:check'} className={`w-5 h-5 ${applying ? 'animate-spin' : ''}`} />
            <span>{t('portfolio.aiReview.apply', { count: approved.size })}</span>
          </button>
        )}
        <button
          onClick={() => onDone(false)}
          disabled={applying}
          className="px-5 py-3 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-xl transition-all flex items-center gap-2"
        >
          <Icon icon="mdi:close" className="w-5 h-5" />
          <span>{t('portfolio.aiReview.discard')}</span>
        </button>
      </div>
    </div>
  );
}
