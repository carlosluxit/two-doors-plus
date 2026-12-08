import { useEffect, useRef, useState } from 'react';
import { useQuote, useQuoteDispatch } from '../context/QuoteContext';
import { usePricing } from '../context/PricingContext';
import { useLang } from '../i18n';
import { PRODUCT_CARD_BY_KEY, formatMoney, productImage, resolveItem, typeImage } from '../data/products';
import { supabase } from '../lib/supabase';
import { invokeFunction } from '../lib/functions';
import { generateQuotePdfBase64 } from '../lib/generateQuotePdf';
import { PHONE_DISPLAY } from '../lib/contact';
import {
  Calendar,
  CreditCard,
  Phone,
  Shield,
  Clock,
  FileText,
  Printer,
  RotateCcw,
  Loader2,
  AlertCircle,
  Mail,
  Tag,
  Check,
  Info,
} from 'lucide-react';

// Columns added by supabase/migrations — the quote still saves if they are not there yet
const OPTIONAL_QUOTE_COLUMNS = ['frame_color', 'language', 'quote_mode'];
const OPTIONAL_ITEM_COLUMNS = ['config'];

async function insertRows(table, rows, optionalColumns) {
  let { error } = await supabase.from(table).insert(rows);
  if (error && (error.code === 'PGRST204' || /column/i.test(error.message || ''))) {
    const strip = (row) => Object.fromEntries(Object.entries(row).filter(([k]) => !optionalColumns.includes(k)));
    ({ error } = await supabase.from(table).insert(Array.isArray(rows) ? rows.map(strip) : strip(rows)));
  }
  return error;
}

function buildLineItems(items, priceEntries, quick) {
  return items.map((item) => {
    const r = resolveItem(priceEntries, item, quick);
    return { ...item, productType: r.productType ?? item.subType, calc: r.calc ?? null, qty: item.quantity || 1 };
  });
}

export default function StepQuote() {
  const state = useQuote();
  const dispatch = useQuoteDispatch();
  const { priceEntries, priceList } = usePricing();
  const { t, lang } = useLang();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const [promoStatus, setPromoStatus] = useState(null); // null | 'checking' | { ok, key }
  const submissionStartedRef = useRef(false); // sync guard against StrictMode double-mount
  const savedRef = useRef(null); // { quote, items } as saved, for re-issuing the PDF

  const quoteDate = new Date();
  const expiryDate = new Date(quoteDate);
  expiryDate.setDate(expiryDate.getDate() + 5);
  const formatDate = (d) => d.toLocaleDateString(lang === 'es' ? 'es-US' : 'en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  const quick = state.quoteMode === 'quick';
  const lineItems = buildLineItems(state.items, priceEntries, quick);
  const itemsSubtotal = lineItems.reduce((sum, li) => sum + (li.calc?.unitSubtotal ?? 0) * li.qty, 0);
  const markupAmount = lineItems.reduce((sum, li) => sum + (li.calc?.unitMarkup ?? 0) * li.qty, 0);
  const total = lineItems.reduce((sum, li) => sum + (li.calc?.lineTotal ?? 0), 0);
  const hasPrices = total > 0;
  const unpricedCount = lineItems.filter((li) => !li.calc).length;
  const promo = state.promo;
  const finalTotal = promo ? promo.total : total;

  useEffect(() => {
    if (state.quoteGenerated || submitted) return;
    if (submissionStartedRef.current) return; // guard against StrictMode double-mount
    submissionStartedRef.current = true;
    submitQuote();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function sendQuoteEmail(quote, items, extra = {}) {
    // The PDF is rendered client-side so it matches what the customer sees on screen.
    let pdfBase64 = null;
    try {
      pdfBase64 = await generateQuotePdfBase64(quote, items, { customer: true, lang });
    } catch (pdfErr) {
      console.error('PDF generation failed:', pdfErr);
    }
    await invokeFunction('submit-quote', { quoteId: quote.id, pdfBase64, ...extra });
  }

  async function submitQuote() {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const quoteId = crypto.randomUUID();

      const quoteErr = await insertRows('quotes', {
        id: quoteId,
        quote_number: '',
        price_list_id: priceList?.id ?? null,
        price_list_name: priceList?.name ?? 'Manual',
        client_first_name: state.clientInfo.firstName,
        client_last_name: state.clientInfo.lastName,
        client_email: state.clientInfo.email,
        client_phone: state.clientInfo.phone,
        client_address: state.clientInfo.address,
        client_city: state.clientInfo.city,
        client_zip: state.clientInfo.zip,
        project_type: state.projectType,
        measure_from: state.measureFrom,
        items_subtotal: Math.round(itemsSubtotal * 100) / 100,
        markup_rate: 0.30,
        markup_amount: Math.round(markupAmount * 100) / 100,
        total: Math.round(total * 100) / 100,
        status: 'pending',
        frame_color: state.frameColor,
        language: lang,
        quote_mode: state.quoteMode,
      }, OPTIONAL_QUOTE_COLUMNS);
      if (quoteErr) throw quoteErr;

      const quoteItems = lineItems.map((li, idx) => ({
        quote_id: quoteId,
        item_category: li.itemCategory,
        product_type: li.productType,
        label: li.label || null,
        width: li.width,
        height: li.height || 0,
        quantity: li.qty,
        door_variant: li.itemCategory === 'door' ? li.doorStyle || 'traditional' : null,
        glass_type: li.glassType || null,
        base_price: li.calc?.basePrice ?? 0,
        install_fee: li.calc?.installFee ?? 0,
        unit_subtotal: li.calc?.unitSubtotal ?? 0,
        unit_markup: li.calc?.unitMarkup ?? 0,
        unit_total: li.calc?.unitTotal ?? 0,
        line_total: li.calc?.lineTotal ?? 0,
        sort_order: idx,
        config: li.config || null,
      }));

      const itemsErr = await insertRows('quote_items', quoteItems, OPTIONAL_ITEM_COLUMNS);
      if (itemsErr) throw itemsErr;

      // Read back the DB-generated quote number (e.g. DP-001) and the saved rows for the PDF
      const { data: savedQuote } = await supabase.from('quotes').select('*').eq('id', quoteId).single();
      const { data: savedItems } = await supabase.from('quote_items').select('*').eq('quote_id', quoteId).order('sort_order');

      // Carry what the customer chose even where the columns are not in the database yet
      const quoteForPdf = { ...savedQuote, id: quoteId, frame_color: savedQuote?.frame_color ?? state.frameColor };
      const itemsForPdf = (savedItems || []).map((row, i) => ({ ...row, config: row.config ?? quoteItems[i]?.config ?? null }));
      savedRef.current = { quote: quoteForPdf, items: itemsForPdf };

      try {
        await sendQuoteEmail(quoteForPdf, itemsForPdf);
      } catch { /* the quote is saved; the team still sees it */ }

      dispatch({
        type: 'GENERATE_QUOTE',
        quoteId: savedQuote?.quote_number || quoteId.slice(0, 8).toUpperCase(),
        quoteData: { id: quoteId },
      });
      setSubmitted(true);
    } catch (err) {
      console.error('Quote submission error:', err);
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function applyPromo(e) {
    e.preventDefault();
    const code = promoInput.trim();
    if (!code) {
      setPromoStatus({ ok: false, key: 'promo.errEmpty' });
      return;
    }
    const quoteId = state.quoteData?.id;
    if (!quoteId) return;

    setPromoStatus('checking');
    const res = await invokeFunction('apply-promo', { quoteId, code });
    if (res.data?.ok) {
      const applied = { code: res.data.code, discount: Number(res.data.discount), total: Number(res.data.total) };
      dispatch({ type: 'SET_PROMO', promo: applied });
      setPromoStatus({ ok: true, key: 'promo.applied' });
      // Re-issue the email + PDF so they carry the same discounted total
      if (savedRef.current) {
        const quote = { ...savedRef.current.quote, total: applied.total, promo_code: applied.code, discount_amount: applied.discount };
        sendQuoteEmail(quote, savedRef.current.items, { updated: true }).catch(() => {});
      }
      return;
    }
    const reason = res.data?.reason;
    const key = reason === 'expired' ? 'promo.errExpired'
      : reason === 'already_applied' ? 'promo.errAlready'
      : reason === 'invalid' ? 'promo.errInvalid'
      : 'promo.errUnavailable';
    setPromoStatus({ ok: false, key });
  }

  if (submitting) {
    return (
      <div className="max-w-sm mx-auto px-5 py-24 text-center animate-fade-in">
        <Loader2 className="w-8 h-8 text-accent animate-spin mx-auto mb-4" strokeWidth={1.5} />
        <h2 className="text-lg font-semibold text-primary mb-1.5">{t('quote.generating')}</h2>
        <p className="text-sm text-muted">{t('quote.generatingSub')}</p>
      </div>
    );
  }

  if (submitError) {
    return (
      <div className="max-w-sm mx-auto px-5 py-24 text-center animate-fade-in">
        <AlertCircle className="w-8 h-8 text-danger mx-auto mb-4" strokeWidth={1.5} />
        <h2 className="text-lg font-semibold text-primary mb-1.5">{t('quote.errorTitle')}</h2>
        <p className="text-sm text-muted mb-6">{t('quote.errorBody', { phone: PHONE_DISPLAY })}</p>
        <button
          onClick={submitQuote}
          className="bg-amber-400 text-primary px-6 py-2.5 rounded-lg text-sm font-bold hover:bg-amber-300 shadow-lg shadow-amber-400/30 cursor-pointer"
        >
          {t('quote.tryAgain')}
        </button>
      </div>
    );
  }

  const describe = (li) => {
    const parts = [];
    if (li.itemCategory === 'door' && li.doorStyle && li.doorStyle !== 'traditional') parts.push(t(`doorStyle.${li.doorStyle}`));
    if (li.config) parts.push(li.config);
    if (li.glassType && !quick) parts.push(t(`glass.${li.glassType}`));
    return parts.join(' · ');
  };
  const sizeOf = (li) =>
    li.productType === 'circle'
      ? `${li.width}" ${t('quote.diameterShort')}`
      : li.productType === 'half_moon'
      ? `${li.width}" + ${li.height}"`
      : `${li.width}" × ${li.height}"`;
  const thumbOf = (li) => {
    const card = PRODUCT_CARD_BY_KEY[li.productKey];
    return card && !card.doorKinds ? productImage(card.img, state.frameColor) : typeImage(li.productType, state.frameColor);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-5 py-8 sm:py-10 animate-slide-up">
      {/* Quote header — the one place a price is shown */}
      <div className="bg-primary text-white rounded-xl p-5 sm:p-8 mb-6">
        <div className="flex items-center gap-2 mb-2">
          <Shield className="w-4 h-4 text-accent" strokeWidth={1.5} />
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-widest">EZPZ Windows</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-semibold mb-1">{t('quote.title')}</h2>
        <p className="text-slate-400 text-xs">{t('quote.number', { number: state.quoteId || '…' })}</p>

        <div className="mt-5 pt-5 border-t border-white/10">
          {hasPrices ? (
            <>
              <div className="text-[11px] font-semibold text-slate-300 uppercase tracking-widest mb-1">{t('quote.totalLabel')}</div>
              {promo && (
                <div className="text-sm text-slate-400 line-through tabular-nums">{formatMoney(total)}</div>
              )}
              <div data-testid="total-project-price" className="text-3xl sm:text-4xl font-bold text-amber-400 tabular-nums break-words">
                {formatMoney(finalTotal)}
              </div>
              {promo && (
                <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                  <Tag className="w-3.5 h-3.5" strokeWidth={1.75} />
                  {t('quote.discountLine', { code: promo.code, amount: formatMoney(promo.discount) })}
                </div>
              )}
              <p className="text-xs text-slate-300 mt-2">{t('quote.includes')}</p>
            </>
          ) : (
            <div className="text-sm text-slate-300">{t('quote.custom')}</div>
          )}
        </div>

        <div className="mt-5 flex flex-wrap gap-2.5 text-xs">
          <div className="flex items-center gap-1.5 bg-white/5 px-3 py-1.5 rounded-md">
            <Calendar className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
            <span className="text-slate-300">{t('quote.issued', { date: formatDate(quoteDate) })}</span>
          </div>
          <div className="flex items-center gap-1.5 bg-accent/15 text-accent-light px-3 py-1.5 rounded-md font-medium">
            <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>{t('quote.validUntil', { date: formatDate(expiryDate) })}</span>
          </div>
        </div>
      </div>

      {hasPrices && unpricedCount > 0 && (
        <div className="flex items-start gap-2.5 bg-accent/5 border border-accent/20 rounded-lg p-3.5 mb-6 text-xs text-slate-700">
          <Info className="w-4 h-4 text-accent flex-shrink-0 mt-px" strokeWidth={1.5} />
          <span>{t(unpricedCount === 1 ? 'quote.unpricedOne' : 'quote.unpricedMany', { count: unpricedCount })}</span>
        </div>
      )}

      {/* Promo code */}
      {hasPrices && (
        <div className="border border-border bg-white rounded-lg p-4 sm:p-5 mb-6 print:hidden">
          <label htmlFor="promo-code" className="text-xs font-semibold text-primary flex items-center gap-2 mb-2.5">
            <Tag className="w-3.5 h-3.5 text-accent" strokeWidth={1.75} /> {t('promo.label')}
          </label>
          {promo ? (
            <div role="status" className="flex items-start gap-2 text-xs text-success font-medium">
              <Check className="w-4 h-4 flex-shrink-0" strokeWidth={2} />
              <span>{t('promo.applied', { code: promo.code, amount: formatMoney(promo.discount), total: formatMoney(promo.total) })}</span>
            </div>
          ) : (
            <form onSubmit={applyPromo} className="flex gap-2">
              <input
                id="promo-code"
                type="text"
                autoCapitalize="characters"
                autoComplete="off"
                maxLength={32}
                value={promoInput}
                onChange={(e) => { setPromoInput(e.target.value.toUpperCase()); if (promoStatus !== 'checking') setPromoStatus(null); }}
                placeholder={t('promo.placeholder')}
                className="flex-1 min-w-0 border border-border rounded-lg px-3 py-2.5 text-sm font-medium tracking-wide text-primary uppercase placeholder:normal-case placeholder:font-normal placeholder:tracking-normal focus:border-accent outline-none"
              />
              <button
                type="submit"
                disabled={promoStatus === 'checking' || !submitted}
                className="bg-amber-400 text-primary px-5 py-2.5 rounded-lg text-sm font-bold hover:bg-amber-300 shadow-lg shadow-amber-400/30 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center gap-2"
              >
                {promoStatus === 'checking' && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />}
                {t('promo.apply')}
              </button>
            </form>
          )}
          {!promo && promoStatus && promoStatus !== 'checking' && (
            <p role="alert" className="text-xs text-danger mt-2">{t(promoStatus.key, { phone: PHONE_DISPLAY })}</p>
          )}
        </div>
      )}

      {/* Email notice */}
      {submitted && (
        <div className="flex items-center gap-2.5 bg-success/5 border border-success/20 rounded-lg p-3.5 mb-6">
          <Mail className="w-4 h-4 text-success flex-shrink-0" strokeWidth={1.5} />
          <div className="text-xs min-w-0">
            <span className="font-medium text-success">{t('quote.sent')}</span>{' '}
            <span className="text-muted break-all">{t('quote.sentTo', { email: state.clientInfo.email })}</span>
          </div>
        </div>
      )}

      {/* Project Details */}
      <div className="border border-border bg-white rounded-lg p-5 mb-6">
        <h3 className="text-xs font-semibold text-muted uppercase tracking-widest mb-3 flex items-center gap-2">
          <FileText className="w-3.5 h-3.5" strokeWidth={1.5} /> {t('quote.projectDetails')}
        </h3>
        <div className="grid sm:grid-cols-2 gap-x-8 gap-y-2 text-sm">
          <Detail label={t('quote.client')} value={`${state.clientInfo.firstName} ${state.clientInfo.lastName}`} strong />
          <Detail label={t('quote.email')} value={state.clientInfo.email} />
          <Detail label={t('quote.phone')} value={state.clientInfo.phone} />
          <Detail label={t('quote.property')} value={`${state.clientInfo.address}${state.clientInfo.city ? `, ${state.clientInfo.city}` : ''} ${state.clientInfo.zip}`} />
          <Detail label={t('quote.measurement')} value={t(state.measureFrom === 'outside' ? 'quote.measureOutside' : 'quote.measureInside')} />
          {state.frameColor && <Detail label={t('quote.frameColor')} value={t(`frame.${state.frameColor}`)} />}
        </div>
      </div>

      {/* What is included — no prices per item */}
      <div className="border border-border bg-white rounded-lg overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-border">
          <h3 className="text-xs font-semibold text-muted uppercase tracking-widest flex items-center gap-2">
            <FileText className="w-3.5 h-3.5" strokeWidth={1.5} /> {t('quote.selection')}
          </h3>
        </div>
        <ul>
          {lineItems.map((li, i) => {
            const thumb = thumbOf(li);
            const detail = describe(li);
            return (
              <li key={li.id} className={`flex items-center gap-3 px-4 sm:px-5 py-3 ${i > 0 ? 'border-t border-border' : ''}`}>
                {thumb && <img src={thumb} alt="" className="w-11 h-11 object-contain flex-shrink-0 rounded border border-slate-100 bg-white" />}
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-primary">{li.label || t(`type.${li.productType}`)}</div>
                  <div className="text-[11px] text-muted">
                    {li.label ? `${t(`type.${li.productType}`)}${detail ? ' · ' : ''}` : ''}{detail}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-xs text-slate-700 tabular-nums">{sizeOf(li)}</div>
                  <div className="text-[11px] text-muted">{t('common.qty')}: {li.qty}</div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Guarantee */}
      <div className="bg-accent/5 border border-accent/20 rounded-lg p-5 mb-6">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" strokeWidth={1.5} />
          <div>
            <h4 className="text-sm font-semibold text-primary mb-1">{t('quote.guaranteeTitle')}</h4>
            <p className="text-xs text-muted leading-relaxed">{t('quote.guaranteeBody')}</p>
          </div>
        </div>
      </div>

      {/* Next Steps */}
      <div className="border border-border bg-white rounded-lg p-5 mb-6 print:hidden">
        <h3 className="text-sm font-semibold text-primary mb-4">{t('quote.readyTitle')}</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          <button className="flex items-center gap-3 p-3.5 bg-amber-400 text-primary rounded-lg text-sm font-bold hover:bg-amber-300 shadow-lg shadow-amber-400/30 transition-colors cursor-pointer">
            <CreditCard className="w-5 h-5" strokeWidth={1.5} />
            <div className="text-left">
              <div>{t('quote.deposit')}</div>
              <div className="text-[11px] font-normal text-primary/70">{t('quote.depositSub')}</div>
            </div>
          </button>
          <button className="flex items-center gap-3 p-3.5 border border-primary text-primary rounded-lg text-sm font-medium hover:bg-primary/5 transition-colors cursor-pointer">
            <Calendar className="w-5 h-5" strokeWidth={1.5} />
            <div className="text-left">
              <div>{t('quote.visit')}</div>
              <div className="text-[11px] font-normal text-muted">{t('quote.visitSub')}</div>
            </div>
          </button>
        </div>
        <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted">
          <Phone className="w-3.5 h-3.5" strokeWidth={1.5} />
          {t('quote.orCall', { phone: PHONE_DISPLAY })}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3 mb-8 print:hidden">
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium text-muted hover:text-primary hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" strokeWidth={1.5} /> {t('quote.print')}
        </button>
        <button
          onClick={() => dispatch({ type: 'RESET' })}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium text-muted hover:text-primary hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} /> {t('quote.newQuote')}
        </button>
      </div>

      <div className="text-center text-[11px] text-slate-400 pb-8">
        <p>{t('quote.disclaimer')}</p>
        <p className="mt-1.5">&copy; {new Date().getFullYear()} EZPZ Windows &middot; South Florida</p>
      </div>
    </div>
  );
}

function Detail({ label, value, strong }) {
  return (
    <div className="min-w-0">
      <span className="text-muted text-xs">{label}</span>{' '}
      <span className={`text-primary break-words ${strong ? 'font-medium' : ''}`}>{value}</span>
    </div>
  );
}
