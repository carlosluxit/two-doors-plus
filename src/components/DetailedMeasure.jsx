import { useEffect, useState } from 'react';
import { useQuote, useQuoteDispatch } from '../context/QuoteContext';
import { usePricing } from '../context/PricingContext';
import { useLang } from '../i18n';
import { GLASS_TYPES, cardsForProject, productImage, resolveItem } from '../data/products';
import CameraMeasure from './CameraMeasure';
import { AlertCircle, PlayCircle, Trash2 } from 'lucide-react';
import { DimInput, MeasureBanners, NavButtons, SizeNotice } from './flowUi';

// Detailed Selection, part 2: one measurement entry per selected unit. No prices here.
export default function DetailedMeasure() {
  const state = useQuote();
  const dispatch = useQuoteDispatch();
  const { priceEntries, loading } = usePricing();
  const { t } = useLang();
  const [measureItem, setMeasureItem] = useState(null);

  const cards = cardsForProject(state.projectType);
  const measureFrom = state.measureFrom || 'inside';
  const resolutions = new Map(state.items.map((item) => [item.id, resolveItem(priceEntries, item, false)]));

  useEffect(() => {
    if (state.items.length === 0) dispatch({ type: 'SET_DETAIL_PHASE', phase: 'select' });
  }, [state.items.length, dispatch]);

  const windowUnits = state.items.filter((i) => i.itemCategory === 'window').length;
  const needsMoreWindows = state.projectType === 'windows' && windowUnits < 3;
  const incomplete = state.items.filter((i) => resolutions.get(i.id).status === 'incomplete').length;
  const unsupported = state.items.filter((i) => resolutions.get(i.id).status === 'unsupported').length;
  const canProceed = state.items.length > 0 && !loading && !needsMoreWindows && incomplete === 0 && unsupported === 0;

  const hint = unsupported > 0
    ? t('items.hintUnsupported')
    : incomplete > 0
    ? t('items.hintIncomplete', { count: incomplete })
    : undefined;

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-5 py-10 animate-fade-in">
      <h2 className="text-xl font-semibold text-primary text-center mb-1.5">{t('measure.title')}</h2>
      <p className="text-sm text-muted text-center mb-6">{t('measure.subtitle')}</p>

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

      {cards.map((card) => {
        const units = state.items.filter((i) => i.productKey === card.key);
        if (!units.length) return null;
        const name = t(`product.${card.key}.name`);
        return (
          <section key={card.key} className="mb-7">
            <div className="flex items-center gap-3 mb-2.5">
              <div className="w-12 h-12 flex-shrink-0 rounded-lg border border-border bg-white overflow-hidden">
                <img src={productImage(card.img, state.frameColor)} alt="" className="w-full h-full object-contain" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-primary leading-snug">{name}</h3>
                <p className="text-[11px] text-muted">{t(units.length === 1 ? 'measure.unitsOne' : 'measure.unitsMany', { count: units.length })}</p>
              </div>
            </div>
            <div className="space-y-2.5">
              {units.map((item, idx) => (
                <UnitCard
                  key={item.id}
                  item={item}
                  card={card}
                  name={name}
                  index={idx}
                  count={units.length}
                  measureFrom={measureFrom}
                  resolution={resolutions.get(item.id)}
                  loading={loading}
                  dispatch={dispatch}
                  onMeasure={() => setMeasureItem({ id: item.id, itemCategory: item.itemCategory })}
                />
              ))}
            </div>
          </section>
        );
      })}

      {needsMoreWindows && state.items.length > 0 && (
        <div role="alert" className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-amber-200 bg-amber-50 mb-4 text-xs text-amber-800">
          <AlertCircle className="w-4 h-4 flex-shrink-0" strokeWidth={1.5} />
          <span>{t('items.minWindows', { count: windowUnits, more: 3 - windowUnits })}</span>
        </div>
      )}

      <NavButtons
        onBack={() => dispatch({ type: 'SET_DETAIL_PHASE', phase: 'select' })}
        onNext={() => dispatch({ type: 'NEXT_STEP' })}
        canProceed={canProceed}
        hint={hint}
      />
    </div>
  );
}

function Choice({ label, options, value, onChange, cols = 'grid-cols-2' }) {
  return (
    <div className="mb-3">
      <span className="text-[10px] text-muted uppercase tracking-wide block mb-1.5">{label}</span>
      <div className={`grid ${cols} gap-1.5`}>
        {options.map(([key, text]) => (
          <button
            key={key}
            type="button"
            aria-pressed={value === key}
            onClick={() => onChange(key)}
            className={`text-[11px] px-2 py-2 rounded-md border font-medium transition-all cursor-pointer ${
              value === key ? 'bg-primary text-white border-primary' : 'bg-white text-slate-600 border-border hover:border-slate-300'
            }`}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

function UnitCard({ item, card, name, index, count, measureFrom, resolution, loading, dispatch, onMeasure }) {
  const { t } = useLang();
  const update = (updates) => dispatch({ type: 'UPDATE_ITEM', id: item.id, updates });
  const isCircle = item.subType === 'circle';
  const isHalfMoon = item.subType === 'half_moon';
  const side = measureFrom === 'outside' ? 'Outside' : 'Inside';

  return (
    <div className="bg-white border border-border rounded-xl p-3.5 sm:p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-primary">
          {t('measure.unitOf', { n: index + 1, total: count })}
        </span>
        <div className="flex items-center gap-0.5">
          <button type="button" onClick={onMeasure} title={t('items.howToMeasure')} aria-label={t('items.howToMeasure')} className="p-1.5 text-muted hover:text-accent rounded-md transition-colors cursor-pointer">
            <PlayCircle className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <button type="button" onClick={() => dispatch({ type: 'REMOVE_ITEM', id: item.id })} title={t('common.remove')} aria-label={t('common.remove')} className="p-1.5 text-muted hover:text-danger rounded-md transition-colors cursor-pointer">
            <Trash2 className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {card.configs && (
        <Choice
          label={t('measure.panelConfig')}
          options={card.configs.map((c) => [c, c])}
          value={item.config}
          onChange={(config) => update({ config })}
        />
      )}

      {card.shapes && (
        <>
          <Choice
            label={t('measure.shape')}
            cols="grid-cols-3"
            options={card.shapes.map((s) => [s, t(`shape.${s}`)])}
            value={item.subType}
            onChange={(subType) => update({ subType })}
          />
          {(isCircle || isHalfMoon) && (
            <p className="mb-3 px-3 py-2.5 bg-blue-50 border border-blue-200 rounded-lg text-[11px] text-slate-700 leading-relaxed">
              {t(isCircle ? 'measure.circleHelp' : 'measure.halfMoonHelp')}
            </p>
          )}
        </>
      )}

      {card.doorKinds && (
        <>
          <Choice
            label={t('measure.doorKind')}
            options={card.doorKinds.map((k) => [k, t(`doorKind.${k}`)])}
            value={item.subType}
            onChange={(subType) => update({ subType })}
          />
          <Choice
            label={t('measure.doorDesign')}
            cols="grid-cols-1 sm:grid-cols-3"
            options={card.styles.map((s) => [s, t(`doorStyle.${s}`)])}
            value={item.doorStyle}
            onChange={(doorStyle) => update({ doorStyle })}
          />
        </>
      )}

      {item.itemCategory === 'window' && (
        <Choice
          label={t('measure.glassType')}
          cols="grid-cols-4"
          options={Object.keys(GLASS_TYPES).map((g) => [g, t(`glass.${g}`)])}
          value={item.glassType || 'clear'}
          onChange={(glassType) => update({ glassType })}
        />
      )}

      {isCircle ? (
        <DimInput label={t('items.diameter')} value={item.width} onChange={(width) => update({ width })} />
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <DimInput
            label={isHalfMoon ? t('items.width') : t(`items.width${side}`)}
            value={item.width}
            onChange={(width) => update({ width })}
          />
          <DimInput
            tone="primary"
            label={isHalfMoon ? t('items.centerToTop') : t(`items.height${side}`)}
            value={item.height}
            onChange={(height) => update({ height })}
          />
        </div>
      )}

      <SizeNotice resolution={resolution} product={name} loading={loading} />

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
