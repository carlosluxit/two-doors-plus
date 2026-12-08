import { Fragment } from 'react';
import { useQuote, useQuoteDispatch } from '../context/QuoteContext';
import { Zap, SlidersHorizontal, Check } from 'lucide-react';
import { useLang } from '../i18n';
import { NavButtons } from './flowUi';

const OPTIONS = [
  { key: 'quick', icon: Zap },
  { key: 'detailed', icon: SlidersHorizontal },
];

export default function StepQuoteMode() {
  const state = useQuote();
  const dispatch = useQuoteDispatch();
  const { t } = useLang();
  const selected = state.quoteMode;

  return (
    <div className="max-w-lg mx-auto px-5 py-14 animate-fade-in">
      <h2 className="text-xl font-semibold text-primary text-center mb-1.5">
        {t('mode.title')}
      </h2>
      <p className="text-sm text-muted text-center mb-10">
        {t('mode.subtitle')}
      </p>

      <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-2 sm:gap-3 mb-8">
        {OPTIONS.map(({ key, icon: Icon }, i) => {
          const active = selected === key;
          return (
            <Fragment key={key}>
            {i > 0 && (
              <div className="flex items-center justify-center">
                <span className="w-9 h-9 rounded-full bg-white border border-border flex items-center justify-center text-xs font-bold text-primary uppercase">{t('common.or')}</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => dispatch({ type: 'SET_QUOTE_MODE', quoteMode: key })}
              className={`relative rounded-lg border p-5 text-left transition-all cursor-pointer ${
                active ? 'border-accent bg-accent/5' : 'border-border bg-white hover:border-slate-300'
              }`}
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${
                active ? 'bg-accent/10 text-accent' : 'bg-slate-50 text-muted'
              }`}>
                <Icon className="w-4.5 h-4.5" strokeWidth={1.5} />
              </div>
              <h3 className="text-lg font-bold text-primary leading-tight mb-1.5">{t(`mode.${key}Title`)}</h3>
              <p className="text-xs font-semibold text-slate-700 leading-snug mb-1.5">{t(`mode.${key}Tagline`)}</p>
              <p className="text-[11px] text-muted leading-relaxed">{t(`mode.${key}Desc`)}</p>
              {active && (
                <div className="absolute top-3 right-3 w-4 h-4 bg-accent rounded-full flex items-center justify-center">
                  <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />
                </div>
              )}
            </button>
            </Fragment>
          );
        })}
      </div>

      <NavButtons
        onBack={() => dispatch({ type: 'PREV_STEP' })}
        onNext={() => dispatch({ type: 'NEXT_STEP' })}
        canProceed={!!selected}
      />
    </div>
  );
}
