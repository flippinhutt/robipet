import { useEffect, useState } from 'react';
import { Icon } from '@iconify/react';
import { useTranslation } from '../../hooks/useTranslation';

interface AiModelsResponse {
  configured: boolean;
  models: string[];
  selected?: string;
  envDefault?: string;
}

interface AiVisionSettingProps {
  updateSetting: (key: string, value: string) => Promise<boolean>;
}

export default function AiVisionSetting({ updateSetting }: AiVisionSettingProps) {
  const { t } = useTranslation();
  const [data, setData] = useState<AiModelsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadModels = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch('/api/ai/models', { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (response.ok) setData(await response.json());
    } catch (error) {
      console.error('Error fetching AI models:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadModels();
  }, []);

  const handleChange = async (value: string) => {
    if (await updateSetting('aiVisionModel', value)) {
      setData(prev => prev && { ...prev, selected: value });
    }
  };

  // Mantener visible el modelo guardado aunque ya no esté instalado
  const models = data?.selected && !data.models.includes(data.selected) ? [data.selected, ...data.models] : data?.models || [];

  return (
    <div className="bg-slate-800/30 rounded-xl border border-slate-700/50 p-4">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500 to-teal-600 flex items-center justify-center">
          <Icon icon="mdi:robot-outline" className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-white">{t('config.aiVision.title')}</h3>
          <p className="text-slate-400 text-sm">{t('config.aiVision.description')}</p>
        </div>
        <button
          onClick={loadModels}
          disabled={loading}
          title={t('config.aiVision.refresh')}
          aria-label={t('config.aiVision.refresh')}
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/50 transition-all disabled:opacity-50"
        >
          <Icon icon="mdi:refresh" className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading && !data ? (
        <p className="text-slate-400 text-sm">{t('config.aiVision.loading')}</p>
      ) : !data?.configured ? (
        <p className="text-slate-400 text-sm">{t('config.aiVision.notConfigured')}</p>
      ) : (
        <>
          <div className="relative">
            <select
              className="w-full pl-10 pr-4 py-3 border border-slate-700 rounded-xl bg-slate-800/50 text-white focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all duration-200 appearance-none cursor-pointer"
              value={data.selected || ''}
              onChange={(e) => handleChange(e.target.value)}
            >
              <option value="">
                {data.envDefault ? t('config.aiVision.useDefault', { model: data.envDefault }) : t('config.aiVision.disabled')}
              </option>
              {models.map(model => (
                <option key={model} value={model}>{model}</option>
              ))}
            </select>
            <Icon icon="mdi:eye-outline" className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Icon icon="mdi:chevron-down" className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
          </div>
          {data.models.length === 0 && (
            <p className="text-amber-400 text-sm mt-2">{t('config.aiVision.noModels')}</p>
          )}
        </>
      )}
    </div>
  );
}
