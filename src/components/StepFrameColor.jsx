import { useQuote, useQuoteDispatch } from '../context/QuoteContext';
import { useLang } from '../i18n';
import { productImage } from '../data/products';
import { Check, Info } from 'lucide-react';
import { NavButtons } from './flowUi';

const COLORS = ['white', 'bronze'];

export default function StepFrameColor() {
  const state = useQuote();
  const dispatch = useQuoteDispatch();
  const { t } = useLang();
  const selected = state.frameColor;

  return (
    <div className="max-w-lg mx-auto px-5 py-10 sm:py-14 animate-fade-in">
      <h2 className="text-xl font-semibold text-primary text-center mb-1.5">{t('frame.title')}</h2>
      <p className="text-sm text-muted text-center mb-8">{t('frame.subtitle')}</p>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-5">
        {COLORS.map((color) => {
          const active = selected === color;
          return (
            <button
              key={color}
              type="button"
              aria-pressed={active}
              onClick={() => dispatch({ type: 'SET_FRAME_COLOR', frameColor: color })}
              className={`relative rounded-xl border-2 bg-white p-3 sm:p-4 text-left transition-all cursor-pointer ${
                active ? 'border-accent shadow-md shadow-accent/10' : 'border-border hover:border-slate-300'
              }`}
            >
              <div className="aspect-square rounded-lg bg-white overflow-hidden mb-3">
                <img src={productImage('single-hung', color)} alt={t(`frame.${color}Alt`)} className="w-full h-full object-contain" />
              </div>
              <div className="flex items-center gap-2 mb-1">
                <span
                  aria-hidden="true"
                  className="w-4 h-4 rounded-full border border-slate-300 flex-shrink-0"
                  style={{ background: color === 'white' ? '#ffffff' : '#5c4630' }}
                />
                <h3 className="text-lg font-bold text-primary leading-tight">{t(`frame.${color}`)}</h3>
              </div>
              <p className="text-[11px] sm:text-xs text-muted leading-relaxed">{t(`frame.${color}Desc`)}</p>
              {active && (
                <div className="absolute top-2.5 right-2.5 w-5 h-5 bg-accent rounded-full flex items-center justify-center">
                  <Check className="w-3 h-3 text-white" strokeWidth={3} />
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-start gap-2 px-3.5 py-2.5 rounded-lg bg-slate-50 mb-8 text-[11px] text-muted leading-relaxed">
        <Info className="w-3.5 h-3.5 flex-shrink-0 mt-px" strokeWidth={1.5} />
        <span>{t('frame.note')}</span>
      </div>

      <NavButtons
        onBack={() => dispatch({ type: 'PREV_STEP' })}
        onNext={() => dispatch({ type: 'NEXT_STEP' })}
        canProceed={!!selected}
        hint={t('frame.hint')}
      />
    </div>
  );
}
