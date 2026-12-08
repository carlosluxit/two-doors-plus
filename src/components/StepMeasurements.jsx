import { useState } from 'react';
import { useQuote, useQuoteDispatch } from '../context/QuoteContext';
import { usePricing } from '../context/PricingContext';
import { useLang } from '../i18n';
import { categoriesForProject, resolveItem } from '../data/products';
import CameraMeasure from './CameraMeasure';
import ProductSelect from './ProductSelect';
import DetailedMeasure from './DetailedMeasure';
import { Plus, Trash2, PlayCircle, PanelTop, DoorOpen, PanelLeftOpen, AlertCircle } from 'lucide-react';
import { DimInput, MeasureBanners, NavButtons, QtyField, SizeNotice, YELLOW_BTN } from './flowUi';

export default function StepMeasurements() {
  const state = useQuote();
  if (state.quoteMode !== 'quick') {
    return state.detailPhase === 'measure' && state.items.length > 0 ? <DetailedMeasure /> : <ProductSelect />;
  }
  return <QuickMeasurements />;
}

const SECTIONS = [
  { category: 'window', icon: PanelTop, defaults: { width: 36, height: 48 } },
  { category: 'door', icon: DoorOpen, defaults: { width: 36, height: 80 } },
  { category: 'sliding_door', icon: PanelLeftOpen, defaults: { width: 60, height: 80 } },
];

const QUICK_DEFAULTS = {
  window: { subType: 'single_hung', glassType: 'clear', doorStyle: null },
  door: { subType: 'single_door', doorStyle: 'traditional' },
  sliding_door: { subType: 'sgd_2_panel', doorStyle: null },
};

// Quick & Easy: width, height and quantity only. The product is picked from the size behind the scenes.
function QuickMeasurements() {
  const state = useQuote();
  const dispatch = useQuoteDispatch();
  const { priceEntries, loading } = usePricing();
  const { t } = useLang();
  const [measureItem, setMeasureItem] = useState(null);

  const categories = categoriesForProject(state.projectType);
  const measureFrom = state.measureFrom || 'inside';
  const resolutions = new Map(state.items.map((item) => [item.id, resolveItem(priceEntries, item, true)]));

  const addItem = (category, defaults) => {
    // On phones the new form goes to the top of its list so it is visible right away
    const prepend = window.matchMedia('(max-width: 639px)').matches;
    dispatch({
      type: 'ADD_ITEM',
      prepend,
      item: { itemCategory: category, ...QUICK_DEFAULTS[category], ...defaults, quantity: 1, label: '', photo: null },
    });
  };

  // 3-window minimum for windows-only orders
  const windowCount = state.items
    .filter((i) => i.itemCategory === 'window')
    .reduce((sum, i) => sum + (i.quantity || 1), 0);
  const needsMoreWindows = state.projectType === 'windows' && windowCount < 3;

  const incomplete = state.items.filter((i) => resolutions.get(i.id).status === 'incomplete').length;
  const unsupported = state.items.filter((i) => resolutions.get(i.id).status === 'unsupported').length;
  const canProceed = state.items.length > 0 && !loading && !needsMoreWindows && incomplete === 0 && unsupported === 0;

  const hint = state.items.length === 0
    ? t('items.hintEmpty')
    : unsupported > 0
    ? t('items.hintUnsupported')
    : incomplete > 0
    ? t('items.hintIncomplete', { count: incomplete })
    : undefined;

  return (
    <div className="max-w-lg mx-auto px-5 py-10 animate-fade-in">
      <h2 className="text-xl font-semibold text-primary text-center mb-1.5">{t('items.title')}</h2>
      <p className="text-sm text-muted text-center mb-6">{t('items.quickSubtitle')}</p>

      <MeasureBanners measureFrom={measureFrom} />

      {measureItem && (
        <CameraMeasure
          itemType={measureItem.itemCategory}
          measureFrom={measureFrom}
          onComplete={({ width, height, photo }) => {
            dispatch({ type: 'UPDATE_ITEM', id: measureItem.id, updates: { width, height, photo } });
            setMeasureItem(null);
          }}
          onCancel={() => setMeasureItem(null)}
        />
      )}

      {SECTIONS.filter((s) => categories.includes(s.category)).map(({ category, icon: Icon, defaults }) => {
        const items = state.items.filter((i) => i.itemCategory === category);
        return (
          <div key={category} className="mb-8">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="text-sm font-semibold text-primary flex items-center gap-2">
                <Icon className="w-4 h-4 text-accent" strokeWidth={1.5} />
                {t(`items.section.${category}`)}
                <span className="text-xs font-normal text-muted">({items.length})</span>
              </h3>
              <button
                type="button"
                onClick={() => addItem(category, defaults)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${YELLOW_BTN}`}
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2.5} /> {t(`items.add.${category}`)}
              </button>
            </div>
            {items.length === 0 && (
              <div className="text-center py-8 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                <p className="text-xs text-muted">{t(`items.empty.${category}`)}</p>
              </div>
            )}
            <div className="space-y-3">
              {items.map((item, idx) => (
                <QuickItemCard
                  key={item.id}
                  item={item}
                  index={idx}
                  measureFrom={measureFrom}
                  resolution={resolutions.get(item.id)}
                  loading={loading}
                  dispatch={dispatch}
                  onMeasure={() => setMeasureItem({ id: item.id, itemCategory: category })}
                />
              ))}
            </div>
          </div>
        );
      })}

      {needsMoreWindows && windowCount > 0 && (
        <div role="alert" className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-amber-200 bg-amber-50 mb-4 text-xs text-amber-800">
          <AlertCircle className="w-4 h-4 flex-shrink-0" strokeWidth={1.5} />
          <span>{t('items.minWindows', { count: windowCount, more: 3 - windowCount })}</span>
        </div>
      )}

      <NavButtons
        onBack={() => dispatch({ type: 'PREV_STEP' })}
        onNext={() => dispatch({ type: 'NEXT_STEP' })}
        canProceed={canProceed}
        hint={hint}
      />
    </div>
  );
}

function QuickItemCard({ item, index, measureFrom, resolution, loading, dispatch, onMeasure }) {
  const { t } = useLang();
  const update = (updates) => dispatch({ type: 'UPDATE_ITEM', id: item.id, updates });
  const side = measureFrom === 'outside' ? 'Outside' : 'Inside';

  return (
    <div className="bg-white border border-border rounded-lg p-4 transition-all hover:border-slate-300">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-[11px] font-semibold text-muted bg-slate-100 w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0">
            {index + 1}
          </span>
          <input
            type="text"
            placeholder={t(`items.labelPlaceholder.${item.itemCategory}`)}
            value={item.label}
            onChange={(e) => update({ label: e.target.value })}
            className="border-0 border-b border-transparent focus:border-slate-300 outline-none text-sm py-0.5 px-1 w-40 sm:w-48 min-w-0 text-primary placeholder:text-slate-300"
          />
        </div>
        <div className="flex items-center gap-0.5 flex-shrink-0">
          <button type="button" onClick={onMeasure} title={t('items.howToMeasure')} aria-label={t('items.howToMeasure')} className="p-1.5 text-muted hover:text-accent rounded-md transition-colors cursor-pointer">
            <PlayCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
          <button type="button" onClick={() => dispatch({ type: 'REMOVE_ITEM', id: item.id })} title={t('common.remove')} aria-label={t('common.remove')} className="p-1.5 text-muted hover:text-danger rounded-md transition-colors cursor-pointer">
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      <div className="w-20 mb-3">
        <label className="text-[10px] text-muted uppercase tracking-wide block mb-1">{t('common.qty')}</label>
        <QtyField value={item.quantity} label={t('common.qty')} onChange={(quantity) => update({ quantity })} />
      </div>

      <div className="space-y-1.5">
        <DimInput label={t(`items.width${side}`)} value={item.width} onChange={(width) => update({ width })} />
        <DimInput tone="primary" label={t(`items.height${side}`)} value={item.height} onChange={(height) => update({ height })} />
      </div>

      <SizeNotice resolution={resolution} product={t(`items.section.${item.itemCategory}`)} loading={loading} />

      {item.photo && (
        <div className="mt-3 flex items-center gap-3">
          <img src={item.photo} alt="" className="w-16 h-12 object-contain rounded-md border border-border bg-slate-50" />
          <span className="text-[11px] text-success font-medium">{t('items.photoCaptured')}</span>
          <button type="button" onClick={() => update({ photo: null })} className="text-[11px] text-muted hover:text-danger cursor-pointer">
            {t('common.remove')}
          </button>
        </div>
      )}
    </div>
  );
}
