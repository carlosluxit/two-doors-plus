// Small pieces shared by the quote-flow steps
import { ArrowLeft, ArrowRight, AlertCircle, Info, Ruler } from 'lucide-react';
import { useLang } from '../i18n';
import { PHONE_DISPLAY } from '../lib/contact';

export const YELLOW_BTN = 'bg-amber-400 text-primary hover:bg-amber-300 shadow-lg shadow-amber-400/30';

export function NavButtons({ onBack, onNext, canProceed = true, nextLabel, hint }) {
  const { t } = useLang();
  return (
    <div>
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm text-muted hover:text-primary hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.5} /> {t('common.back')}
        </button>
        <button
          type="button"
          disabled={!canProceed}
          onClick={onNext}
          className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold tracking-wide transition-all ${
            canProceed ? `${YELLOW_BTN} cursor-pointer` : 'bg-slate-100 text-slate-300 cursor-not-allowed'
          }`}
        >
          {nextLabel || t('common.continue')} <ArrowRight className="w-4 h-4" strokeWidth={2} />
        </button>
      </div>
      {!canProceed && hint && (
        <p className="text-[11px] text-muted text-right mt-2" aria-live="polite">{hint}</p>
      )}
    </div>
  );
}

const range = (min, max) => Array.from({ length: max - min + 1 }, (_, i) => min + i);

// Phones get a native picker (scroll wheel on iOS); larger screens get a − / + stepper.
export function QtyStepper({ value, min = 0, max = 50, onChange, label }) {
  const clamp = (n) => Math.max(min, Math.min(max, n));
  const btn = 'w-8 h-9 flex items-center justify-center text-base font-semibold text-primary hover:bg-slate-100 disabled:text-slate-300 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed';
  return (
    <>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(clamp(parseInt(e.target.value) || 0))}
        className={`sm:hidden w-16 h-10 border rounded-lg px-2 text-base font-semibold text-center bg-white outline-none cursor-pointer ${
          value > 0 ? 'border-accent text-accent' : 'border-border text-primary'
        }`}
      >
        {range(min, max).map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
      <div className={`hidden sm:inline-flex items-center border rounded-lg overflow-hidden bg-white ${value > 0 ? 'border-accent' : 'border-border'}`}>
        <button type="button" aria-label={`${label} −`} disabled={value <= min} onClick={() => onChange(clamp(value - 1))} className={btn}>−</button>
        <input
          type="number" min={min} max={max} inputMode="numeric" aria-label={label}
          value={value}
          onFocus={(e) => e.target.select()}
          onChange={(e) => onChange(clamp(parseInt(e.target.value) || 0))}
          className={`w-10 h-9 text-center text-sm font-semibold outline-none border-x border-border ${value > 0 ? 'text-accent' : 'text-primary'}`}
        />
        <button type="button" aria-label={`${label} +`} disabled={value >= max} onClick={() => onChange(clamp(value + 1))} className={btn}>+</button>
      </div>
    </>
  );
}

// Quick & Easy quantity: number box on larger screens (unchanged), 1–50 picker on phones.
export function QtyField({ value, onChange, label }) {
  return (
    <>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value) || 1)}
        className="sm:hidden w-full h-11 border border-border rounded-md px-2 text-base font-semibold text-primary text-center bg-white focus:border-accent outline-none cursor-pointer"
      >
        {range(1, 50).map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
      <input
        type="number" min="1" max="50" inputMode="numeric" aria-label={label}
        value={value}
        onFocus={(e) => e.target.select()}
        onChange={(e) => onChange(Math.max(1, Math.min(50, parseInt(e.target.value) || 1)))}
        className="hidden sm:block w-full border border-border rounded-md px-2.5 py-2 text-xs focus:border-accent outline-none text-center"
      />
    </>
  );
}

export function DimInput({ label, value, onChange, tone = 'accent' }) {
  const { t } = useLang();
  return (
    <div className="bg-slate-50 rounded-md p-2.5 min-w-0">
      <div className="flex items-center gap-1.5 mb-1.5">
        <Ruler className={`w-3 h-3 flex-shrink-0 ${tone === 'accent' ? 'text-accent' : 'text-primary'}`} strokeWidth={1.5} />
        <span className="text-[10px] font-medium text-muted uppercase tracking-wide leading-tight">{label}</span>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="number" min="0" max="300" inputMode="numeric" aria-label={label}
          value={value > 0 ? Math.round(value) : ''}
          placeholder="0"
          onFocus={(e) => e.target.select()}
          onChange={(e) => onChange(Math.max(0, Math.min(300, parseInt(e.target.value) || 0)))}
          className="w-full max-w-28 border border-border rounded-lg px-2 py-3 text-lg font-semibold text-primary placeholder:text-slate-300 focus:border-accent outline-none text-center bg-white"
        />
        <span className="text-sm font-medium text-muted">{t('common.inches')}</span>
      </div>
    </div>
  );
}

function acceptedText(t, accepted, product) {
  if (!accepted) return t('validation.generic', { product });
  if (accepted.kind === 'sum') return t('validation.sum', { max: accepted.max });
  if (accepted.kind === 'diameter') return t('validation.diameter', { max: accepted.max });
  const or = ` ${t('common.or')} `;
  if (accepted.kind === 'range') {
    return t('validation.range', {
      product,
      ranges: accepted.ranges.map(([a, b]) => `${a}–${b}`).join(or),
      height: accepted.maxHeight,
    });
  }
  return t('validation.maxSizes', { product, sizes: accepted.sizes.map(([w, h]) => `${w}" × ${h}"`).join(or) });
}

// Validation / status line under an item's measurements. Never shows a price.
export function SizeNotice({ resolution, product, loading }) {
  const { t } = useLang();
  if (loading || !resolution || resolution.status === 'ok' || resolution.status === 'incomplete') return null;
  if (resolution.status === 'unpriced') {
    return (
      <div className="mt-2 flex items-start gap-1.5 text-[11px] text-accent">
        <Info className="w-3.5 h-3.5 flex-shrink-0 mt-px" strokeWidth={1.5} />
        <span>{t('validation.unpriced')}</span>
      </div>
    );
  }
  return (
    <div role="alert" className="mt-2 flex items-start gap-2 px-3 py-2.5 rounded-lg border border-red-200 bg-red-50 text-[11px] text-red-800 leading-relaxed">
      <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-px" strokeWidth={1.75} />
      <span>{acceptedText(t, resolution.accepted, product)} {t('validation.callUs', { phone: PHONE_DISPLAY })}</span>
    </div>
  );
}

export function MeasureBanners({ measureFrom }) {
  const { t } = useLang();
  return (
    <>
      <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-accent/20 bg-accent/5 mb-3 text-xs text-slate-700">
        <Ruler className="w-3.5 h-3.5 text-accent flex-shrink-0" strokeWidth={1.5} />
        <span>{t(measureFrom === 'outside' ? 'items.measuringOutside' : 'items.measuringInside')}</span>
      </div>
      <div className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-50 mb-6 text-[11px] text-muted">
        <Info className="w-3.5 h-3.5 flex-shrink-0" strokeWidth={1.5} />
        <span>{t('items.approxOk')}</span>
      </div>
    </>
  );
}
