import { useQuote, useQuoteDispatch } from '../context/QuoteContext';
import { useLang } from '../i18n';
import { cardsForProject, productImage } from '../data/products';
import { AlertCircle, Check, Info } from 'lucide-react';
import { NavButtons, QtyStepper } from './flowUi';

// Detailed Selection, part 1: one list of product cards with a quantity each. No prices here.
export default function ProductSelect() {
  const state = useQuote();
  const dispatch = useQuoteDispatch();
  const { t } = useLang();

  const cards = cardsForProject(state.projectType);
  const qtyOf = (key) => state.selections[key] || 0;
  const totalUnits = cards.reduce((sum, c) => sum + qtyOf(c.key), 0);
  const windowUnits = cards.filter((c) => c.category === 'window').reduce((sum, c) => sum + qtyOf(c.key), 0);
  const needsMoreWindows = state.projectType === 'windows' && windowUnits > 0 && windowUnits < 3;
  const canProceed = totalUnits > 0 && !needsMoreWindows;

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-5 py-10 animate-fade-in">
      <h2 className="text-xl font-semibold text-primary text-center mb-1.5">{t('select.title')}</h2>
      <p className="text-sm text-muted text-center mb-6">{t('select.subtitle')}</p>

      <div className="flex items-start gap-2 px-3.5 py-2.5 rounded-lg bg-slate-100 mb-5 text-[11px] text-muted leading-relaxed">
        <Info className="w-3.5 h-3.5 flex-shrink-0 mt-px" strokeWidth={1.5} />
        <span>{t(state.measureFrom === 'outside' ? 'select.guidanceOutside' : 'select.guidanceInside')}</span>
      </div>

      <ul className="space-y-2.5 mb-6">
        {cards.map((card) => {
          const qty = qtyOf(card.key);
          const selected = qty > 0;
          const name = t(`product.${card.key}.name`);
          return (
            <li
              key={card.key}
              className={`flex items-center gap-3 rounded-xl border bg-white p-2.5 sm:p-3 transition-colors ${
                selected ? 'border-accent ring-1 ring-accent/30' : 'border-border'
              }`}
            >
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 rounded-lg border border-slate-100 bg-white overflow-hidden">
                <img src={productImage(card.img, state.frameColor)} alt="" loading="lazy" className="w-full h-full object-contain" />
                {selected && (
                  <span className="absolute top-1 left-1 w-4 h-4 bg-accent rounded-full flex items-center justify-center">
                    <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-primary leading-snug">{name}</h3>
                <p className="text-[11px] sm:text-xs text-muted leading-snug mt-0.5">{t(`product.${card.key}.desc`)}</p>
              </div>
              <div className="flex flex-col items-center gap-1 flex-shrink-0">
                <span className="text-[10px] font-medium text-muted uppercase tracking-wide">{t('common.qty')}</span>
                <QtyStepper
                  value={qty}
                  label={`${t('common.qty')} — ${name}`}
                  onChange={(n) => dispatch({ type: 'SET_SELECTION', key: card.key, quantity: n })}
                />
              </div>
            </li>
          );
        })}
      </ul>

      {needsMoreWindows && (
        <div role="alert" className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-amber-200 bg-amber-50 mb-4 text-xs text-amber-800">
          <AlertCircle className="w-4 h-4 flex-shrink-0" strokeWidth={1.5} />
          <span>{t('items.minWindows', { count: windowUnits, more: 3 - windowUnits })}</span>
        </div>
      )}

      {totalUnits > 0 && (
        <p className="text-xs text-center text-muted mb-4" aria-live="polite">
          {t(totalUnits === 1 ? 'select.countOne' : 'select.countMany', { count: totalUnits })}
        </p>
      )}

      <NavButtons
        onBack={() => dispatch({ type: 'PREV_STEP' })}
        onNext={() => dispatch({ type: 'SYNC_SELECTION_ITEMS', cards })}
        canProceed={canProceed}
        hint={totalUnits === 0 ? t('select.hint') : undefined}
      />
    </div>
  );
}
