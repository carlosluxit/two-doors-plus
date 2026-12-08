import { useQuote, useQuoteDispatch } from '../context/QuoteContext';
import { useLang } from '../i18n';
import { ArrowRight, PanelTop, DoorOpen, Home, PanelLeftOpen } from 'lucide-react';

const PROJECT_TYPES = [
  {
    id: 'windows',
    icon: PanelTop,
    titleKey: 'projectType.windows.title',
    descKey: 'projectType.windows.desc',
  },
  {
    id: 'doors',
    icon: DoorOpen,
    titleKey: 'projectType.doors.title',
    descKey: 'projectType.doors.desc',
  },
  {
    id: 'sliding_doors',
    icon: PanelLeftOpen,
    titleKey: 'projectType.sliding.title',
    descKey: 'projectType.sliding.desc',
  },
  {
    id: 'both',
    icon: Home,
    titleKey: 'projectType.both.title',
    descKey: 'projectType.both.desc',
    popular: true,
  },
];

export default function StepProjectType() {
  const state = useQuote();
  const dispatch = useQuoteDispatch();
  const { t } = useLang();
  const canProceed = !!state.projectType;

  return (
    <div className="max-w-md mx-auto px-5 py-14 animate-fade-in">
      <h2 className="text-xl font-semibold text-primary text-center mb-1.5">
        {t('projectType.title')}
      </h2>
      <p className="text-sm text-muted text-center mb-10">
        {t('projectType.subtitle')}
      </p>

      <div className="space-y-3">
        {PROJECT_TYPES.map(({ id, icon: Icon, titleKey, descKey, popular }) => {
          const selected = state.projectType === id;
          return (
            <button
              key={id}
              onClick={() => dispatch({ type: 'SET_PROJECT_TYPE', projectType: id })}
              className={`relative w-full flex items-center gap-4 p-4 rounded-lg border text-left transition-all cursor-pointer ${
                selected
                  ? 'border-accent bg-accent/5'
                  : 'border-border bg-white hover:border-slate-300'
              }`}
            >
              {popular && (
                <span className="absolute -top-2.5 right-4 bg-accent text-white text-[10px] font-semibold px-2.5 py-0.5 rounded-full tracking-wide uppercase">
                  {t('projectType.popular')}
                </span>
              )}
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                selected ? 'bg-accent/10' : 'bg-slate-50'
              }`}>
                <Icon className={`w-5 h-5 ${selected ? 'text-accent' : 'text-muted'}`} strokeWidth={1.5} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-primary">{t(titleKey)}</div>
                <div className="text-xs text-muted mt-0.5">{t(descKey)}</div>
              </div>
              <div
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                  selected ? 'border-accent bg-accent' : 'border-slate-300'
                }`}
              >
                {selected && <div className="w-2 h-2 bg-white rounded-full" />}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-10 flex justify-center">
        <button
          disabled={!canProceed}
          onClick={() => dispatch({ type: 'NEXT_STEP' })}
          className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold tracking-wide transition-all cursor-pointer ${
            canProceed
              ? 'bg-amber-400 text-primary hover:bg-amber-300 shadow-lg shadow-amber-400/30'
              : 'bg-slate-100 text-slate-300 cursor-not-allowed'
          }`}
        >
          {t('common.continue')}
          <ArrowRight className="w-4 h-4" strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}
