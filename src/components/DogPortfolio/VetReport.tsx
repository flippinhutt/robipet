import { createPortal } from 'react-dom';
import { Icon } from '@iconify/react';

interface VetReportProps {
  portfolio: any;
  t: (key: string, params?: Record<string, string | number>) => string;
  formatDate: (date: string) => string;
  formatWeight: (valueInKg: number | string | null | undefined) => string;
  onClose: () => void;
}

// Informe imprimible para el veterinario. "Guardar como PDF" lo da el diálogo de impresión del navegador.
export default function VetReport({ portfolio, t, formatDate, formatWeight, onClose }: VetReportProps) {
  const { dog_info: pet, vaccines = [], medications = [], dewormings = [], medical_reviews = [], weight_history = [] } = portfolio;
  const date = (d?: string) => (d ? formatDate(d) : '-');
  const byDateDesc = (key: string) => (a: any, b: any) => (b[key] || '').localeCompare(a[key] || '');
  const visitTypes: Record<string, string> = {
    routine: t('portfolio.medicalReviews.card.visitTypeRoutine'),
    illness: t('portfolio.medicalReviews.card.visitTypeIllness'),
    emergency: t('portfolio.medicalReviews.card.visitTypeEmergency'),
    follow_up: t('portfolio.medicalReviews.card.visitTypeFollowUp')
  };

  const Table = ({ title, headers, rows }: { title: string; headers: string[]; rows: (string | number | null | undefined)[][] }) => (
    <section className="mb-6 break-inside-avoid-page">
      <h2 className="text-lg font-bold border-b-2 border-gray-800 mb-2">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-gray-500">{t('portfolio.report.none')}</p>
      ) : (
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr>{headers.map(h => <th key={h} className="text-left font-semibold border-b border-gray-400 py-1 pr-3">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="border-b border-gray-200 align-top">
                {row.map((cell, j) => <td key={j} className="py-1 pr-3 whitespace-pre-line">{cell || '-'}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );

  return createPortal(
    <div id="vet-report" className="fixed inset-0 z-[100] overflow-auto bg-white text-gray-900">
      <div className="print:hidden sticky top-0 flex justify-end gap-2 p-3 bg-gray-100 border-b border-gray-300">
        <button onClick={() => window.print()} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700">
          <Icon icon="mdi:printer" className="w-5 h-5" />
          {t('portfolio.report.print')}
        </button>
        <button onClick={onClose} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-300 text-gray-900 font-medium hover:bg-gray-400">
          <Icon icon="mdi:close" className="w-5 h-5" />
          {t('portfolio.report.close')}
        </button>
      </div>

      <div className="max-w-3xl mx-auto p-6 print:p-0">
        <header className="flex items-center gap-4 mb-6">
          {pet.photo_url && <img src={pet.photo_url} alt={pet.name} className="w-20 h-20 rounded-lg object-cover" />}
          <div>
            <h1 className="text-2xl font-bold">{t('portfolio.report.title', { name: pet.name })}</h1>
            <p className="text-sm text-gray-600">{t('portfolio.report.generated', { date: formatDate(new Date().toLocaleDateString('en-CA')) })}</p>
          </div>
        </header>

        <section className="mb-6 grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
          <div><b>{t('portfolio.basicInfo.breed')}:</b> {pet.breed || '-'} <span className="capitalize">({pet.species})</span></div>
          <div><b>{t('portfolio.basicInfo.birthDate')}:</b> {date(pet.birth_date)}</div>
          <div><b>{t('portfolio.physicalData.gender')}:</b> {pet.gender === 'female' ? t('portfolio.physicalData.female') : t('portfolio.physicalData.male')}</div>
          <div><b>{t('common.neutered')}:</b> {Number(pet.neutered) ? t('common.yes') : t('common.no')}</div>
          <div><b>{t('portfolio.physicalData.microchip')}:</b> {pet.microchip || '-'}</div>
          <div><b>{t('portfolio.physicalData.currentWeight')}:</b> {formatWeight(weight_history[0]?.weight_kg ?? pet.weight_kg)}</div>
        </section>

        <Table
          title={t('portfolio.report.activeMedications')}
          headers={[t('portfolio.medications.medicationName'), t('portfolio.medications.dosage'), t('portfolio.medications.frequency'), t('portfolio.medications.startDate'), t('portfolio.medications.endDate')]}
          rows={medications.filter((m: any) => (m.status || 'pending') === 'pending').map((m: any) => [m.medication_name, m.dosage, m.frequency_hours, date(m.start_date), date(m.end_date)])}
        />
        <Table
          title={t('portfolio.vaccines.title')}
          headers={[t('portfolio.vaccines.vaccineName'), t('portfolio.vaccines.vaccineDate'), t('portfolio.vaccines.nextDueDate'), t('portfolio.vaccines.veterinarian')]}
          rows={[...vaccines].sort(byDateDesc('vaccine_date')).map((v: any) => [v.vaccine_name, date(v.vaccine_date), date(v.next_due_date), v.veterinarian])}
        />
        <Table
          title={t('portfolio.medicalReviews.title')}
          headers={[t('portfolio.medicalReviews.visitDate'), t('portfolio.medicalReviews.visitType'), t('portfolio.medicalReviews.reason'), t('portfolio.medicalReviews.diagnosis'), t('portfolio.medicalReviews.treatment')]}
          rows={[...medical_reviews].sort(byDateDesc('visit_date')).map((r: any) => [date(r.visit_date), visitTypes[r.visit_type] || r.visit_type, r.reason, r.diagnosis, r.treatment])}
        />
        <Table
          title={t('portfolio.dewormings.title')}
          headers={[t('portfolio.dewormings.productName'), t('portfolio.dewormings.treatmentDate'), t('portfolio.dewormings.nextTreatmentDate')]}
          rows={[...dewormings].sort(byDateDesc('treatment_date')).map((d: any) => [d.product_name, date(d.treatment_date), date(d.next_treatment_date)])}
        />
        <Table
          title={t('portfolio.weight.title')}
          headers={[t('portfolio.weight.measurementDate'), t('portfolio.weight.weightKg'), t('portfolio.weight.notes')]}
          rows={weight_history.slice(0, 12).map((w: any) => [date(w.measurement_date), formatWeight(w.weight_kg), w.notes])}
        />
      </div>
    </div>,
    document.body
  );
}
