import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { PDFDocument, StandardFonts, rgb } from 'https://esm.sh/pdf-lib@1.17.1';
import { encodeBase64 } from 'https://deno.land/std@0.224.0/encoding/base64.ts';

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY') ?? '';
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

type Lang = 'en' | 'es';

// Customer-facing copy. The customer sees ONE price — the Total Project Price —
// and never a per-item or installation breakdown.
const COPY = {
  en: {
    locale: 'en-US',
    subject: (n: string) => `Your Hurricane Impact Quote — ${n}`,
    subjectUpdated: (n: string) => `Your updated Hurricane Impact Quote — ${n}`,
    ready: 'Your Quote is Ready',
    readyUpdated: 'Your Updated Quote',
    quoteNo: 'Quote #',
    totalLabel: 'Total Project Price',
    includes: 'Total includes product, installation, permits, and fees.',
    validUntil: 'Valid until',
    custom: 'Custom — our team will follow up',
    promo: (code: string, amount: string) => `Promo code ${code} applied: −${amount}`,
    unpriced: (n: number) => n === 1
      ? '1 item needs a custom price and is not in this total. Our team will follow up.'
      : `${n} items need a custom price and are not in this total. Our team will follow up.`,
    projectDetails: 'Project Details',
    client: 'Client',
    phone: 'Phone',
    email: 'Email',
    property: 'Property',
    frameColor: 'Frame color',
    selection: 'Your Selection',
    item: 'Item',
    size: 'Size',
    qty: 'Qty',
    guaranteeTitle: '5-Day Price Guarantee',
    guarantee: (d: string) => `This quote is guaranteed until ${d}, subject to on-site measurement verification. Schedule your free expert visit to lock in this price.`,
    call: 'Call to Schedule',
    footer: "EZPZ Windows · South Florida's Hurricane Impact Window & Door Specialists",
    pdfTitle: 'Your Quote',
    frame: { white: 'White', bronze: 'Bronze' } as Record<string, string>,
  },
  es: {
    locale: 'es-US',
    subject: (n: string) => `Su cotización de ventanas y puertas de impacto — ${n}`,
    subjectUpdated: (n: string) => `Su cotización actualizada — ${n}`,
    ready: 'Su cotización está lista',
    readyUpdated: 'Su cotización actualizada',
    quoteNo: 'Cotización n.º ',
    totalLabel: 'Precio total del proyecto',
    includes: 'El total incluye producto, instalación, permisos y cargos.',
    validUntil: 'Válida hasta',
    custom: 'A medida: nuestro equipo le dará seguimiento',
    promo: (code: string, amount: string) => `Código promocional ${code} aplicado: −${amount}`,
    unpriced: (n: number) => n === 1
      ? '1 artículo necesita un precio a medida y no está en este total. Nuestro equipo le dará seguimiento.'
      : `${n} artículos necesitan un precio a medida y no están en este total. Nuestro equipo le dará seguimiento.`,
    projectDetails: 'Detalles del proyecto',
    client: 'Cliente',
    phone: 'Teléfono',
    email: 'Correo',
    property: 'Propiedad',
    frameColor: 'Color del marco',
    selection: 'Su selección',
    item: 'Artículo',
    size: 'Medida',
    qty: 'Cant.',
    guaranteeTitle: 'Garantía de precio de 5 días',
    guarantee: (d: string) => `Esta cotización está garantizada hasta el ${d}, sujeta a la verificación de medidas en sitio. Programe su visita gratuita del experto para asegurar este precio.`,
    call: 'Llame para programar',
    footer: 'EZPZ Windows · Especialistas en ventanas y puertas de impacto contra huracanes del sur de la Florida',
    pdfTitle: 'Su cotización',
    frame: { white: 'Blanco', bronze: 'Bronce' } as Record<string, string>,
  },
};

const DOOR_VARIANTS: Record<Lang, Record<string, string>> = {
  en: { design: 'Design', wg_traditional: 'Wood Grain Traditional', wg_design: 'Wood Grain Design' },
  es: { design: 'Diseño', wg_traditional: 'Tradicional veta de madera', wg_design: 'Diseño veta de madera' },
};

// Keep in sync with the `type.*` keys in src/i18n/en.js and es.js
const PRODUCT_TYPE_LABELS: Record<Lang, Record<string, string>> = {
  en: {
    single_hung: 'Single Hung Window',
    horizontal_roller_xo: 'Impact Slider Window',
    horizontal_roller_xox: '3pc Sliding Impact Window',
    casement: 'Casement Window',
    fixed_window: 'Fixed Impact Window',
    half_moon: 'Half Moon Window',
    circle: 'Circle Window',
    special_shape: 'Special Shape Window',
    geometric: 'Geometric Window',
    single_door: 'Impact Single French Door',
    double_door: 'Impact Double French Door',
    bermuda_door: 'Bermuda Door',
    picture_window: 'Picture Window',
    side_light: 'Side Light',
    sgd_2_panel: 'Sliding Glass Door (2-panel)',
    sgd_3_panel: 'Sliding Glass Door (3-panel)',
    sgd_4_panel: 'Sliding Glass Door (4-panel)',
  },
  es: {
    single_hung: 'Ventana Single Hung',
    horizontal_roller_xo: 'Ventana corrediza de impacto',
    horizontal_roller_xox: 'Ventana corrediza de impacto de 3 paneles',
    casement: 'Ventana Casement (abatible)',
    fixed_window: 'Ventana fija de impacto',
    half_moon: 'Ventana de media luna',
    circle: 'Ventana circular',
    special_shape: 'Ventana de forma especial',
    geometric: 'Ventana geométrica',
    single_door: 'Puerta francesa sencilla de impacto',
    double_door: 'Puerta francesa doble de impacto',
    bermuda_door: 'Puerta Bermuda',
    picture_window: 'Ventana panorámica',
    side_light: 'Panel lateral',
    sgd_2_panel: 'Puerta corrediza de vidrio (2 paneles)',
    sgd_3_panel: 'Puerta corrediza de vidrio (3 paneles)',
    sgd_4_panel: 'Puerta corrediza de vidrio (4 paneles)',
  },
};

const money = (n: number) =>
  `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function itemName(li: any, lang: Lang) {
  const typeName = PRODUCT_TYPE_LABELS[lang][li.product_type] ?? li.product_type;
  const variant = li.door_variant && DOOR_VARIANTS[lang][li.door_variant] ? ` (${DOOR_VARIANTS[lang][li.door_variant]})` : '';
  const config = li.config ? ` · ${li.config}` : '';
  return (li.label ? `${li.label} — ${typeName}` : typeName) + variant + config;
}

function itemSize(li: any) {
  if (li.product_type === 'circle') return `${li.width}" dia.`;
  if (li.product_type === 'half_moon') return `${li.width}" + ${li.height}"`;
  return `${li.width}" × ${li.height}"`;
}

// Fallback PDF, used only when the browser could not render one. Same rule: one total, no item prices.
async function generateQuotePdf(quote: any, items: any[], lang: Lang): Promise<Uint8Array> {
  const c = COPY[lang];
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  // Standard PDF fonts only cover WinAnsi — drop anything outside it
  const safe = (t: string) => String(t ?? '').replace(/−/g, '-').replace(/[^\x20-\x7E\u00A0-\u00FF—–·]/g, '');

  const pageW = 612;
  const pageH = 792;
  const margin = 40;
  const navy = rgb(0.118, 0.227, 0.373);
  const amber = rgb(0.961, 0.620, 0.043);
  const gray = rgb(0.6, 0.6, 0.6);
  const lightGray = rgb(0.92, 0.92, 0.92);
  const dark = rgb(0.067, 0.094, 0.153);
  const sky = rgb(0.58, 0.76, 0.99);

  let page = pdf.addPage([pageW, pageH]);
  let y = pageH - margin;

  page.drawRectangle({ x: 0, y: pageH - 120, width: pageW, height: 120, color: navy });
  page.drawText('EZPZ WINDOWS', { x: margin, y: pageH - 50, size: 11, font: bold, color: sky });
  page.drawText(safe(c.pdfTitle), { x: margin, y: pageH - 75, size: 22, font: bold, color: rgb(1, 1, 1) });
  page.drawText(safe(`${c.quoteNo}${quote.quote_number}`), { x: margin, y: pageH - 98, size: 11, font, color: sky });

  const total = quote.total > 0 ? money(quote.total) : safe(c.custom);
  const totalSize = quote.total > 0 ? 22 : 10;
  const labelText = safe(c.totalLabel.toUpperCase());
  page.drawText(labelText, { x: pageW - margin - font.widthOfTextAtSize(labelText, 9), y: pageH - 50, size: 9, font, color: sky });
  page.drawText(total, { x: pageW - margin - bold.widthOfTextAtSize(total, totalSize), y: pageH - 75, size: totalSize, font: bold, color: amber });
  const expiryDate = new Date(quote.created_at);
  expiryDate.setDate(expiryDate.getDate() + 5);
  const fmtDate = (d: Date) => d.toLocaleDateString(c.locale, { timeZone: 'America/New_York', month: 'short', day: 'numeric', year: 'numeric' });
  const expText = safe(`${c.validUntil} ${fmtDate(expiryDate)}`);
  page.drawText(expText, { x: pageW - margin - font.widthOfTextAtSize(expText, 9), y: pageH - 98, size: 9, font, color: sky });

  y = pageH - 160;

  page.drawText(safe(c.projectDetails), { x: margin, y, size: 13, font: bold, color: dark });
  y -= 20;
  const details: [string, string][] = [
    [c.client, `${quote.client_first_name} ${quote.client_last_name}`],
    [c.phone, quote.client_phone ?? ''],
    [c.email, quote.client_email ?? ''],
    [c.property, `${quote.client_address ? quote.client_address + ', ' : ''}${quote.client_city ?? ''} ${quote.client_zip ?? ''}`.trim()],
  ];
  if (quote.frame_color) details.push([c.frameColor, c.frame[quote.frame_color] ?? quote.frame_color]);
  for (const [label, value] of details) {
    page.drawText(safe(label), { x: margin, y, size: 10, font, color: gray });
    page.drawText(safe(value), { x: margin + 110, y, size: 10, font, color: dark });
    y -= 16;
  }

  y -= 10;
  page.drawText(safe(c.selection), { x: margin, y, size: 13, font: bold, color: dark });
  y -= 30;

  const colX = { desc: margin, size: margin + 360, qty: pageW - margin };
  page.drawRectangle({ x: margin - 4, y: y - 4, width: pageW - 2 * margin + 8, height: 22, color: lightGray });
  page.drawText(safe(c.item), { x: colX.desc, y, size: 9, font: bold, color: dark });
  page.drawText(safe(c.size), { x: colX.size, y, size: 9, font: bold, color: dark });
  const qtyHdr = safe(c.qty);
  page.drawText(qtyHdr, { x: colX.qty - bold.widthOfTextAtSize(qtyHdr, 9), y, size: 9, font: bold, color: dark });
  y -= 22;

  for (const li of items) {
    if (y < margin + 120) {
      page = pdf.addPage([pageW, pageH]);
      y = pageH - margin;
    }
    const name = safe(itemName(li, lang));
    const maxLabel = 60;
    page.drawText(name.length > maxLabel ? name.slice(0, maxLabel - 1) + '...' : name, { x: colX.desc, y, size: 9, font, color: dark });
    page.drawText(safe(itemSize(li)), { x: colX.size, y, size: 9, font, color: dark });
    const q = String(li.quantity);
    page.drawText(q, { x: colX.qty - font.widthOfTextAtSize(q, 9), y, size: 9, font, color: dark });
    y -= 18;
    page.drawLine({ start: { x: margin, y: y + 6 }, end: { x: pageW - margin, y: y + 6 }, thickness: 0.5, color: lightGray });
  }

  y -= 14;
  if (y < margin + 110) { page = pdf.addPage([pageW, pageH]); y = pageH - margin; }
  page.drawRectangle({ x: margin - 4, y: y - 6, width: pageW - 2 * margin + 8, height: 28, color: navy });
  page.drawText(labelText, { x: margin, y: y + 4, size: 11, font: bold, color: rgb(1, 1, 1) });
  const totalValSize = quote.total > 0 ? 14 : 9;
  page.drawText(total, { x: pageW - margin - bold.widthOfTextAtSize(total, totalValSize), y: y + 2, size: totalValSize, font: bold, color: amber });
  y -= 24;
  if (quote.total > 0) {
    page.drawText(safe(c.includes), { x: margin, y, size: 9, font, color: dark });
    y -= 14;
    if (Number(quote.discount_amount) > 0) {
      page.drawText(safe(c.promo(quote.promo_code ?? '', money(quote.discount_amount))), { x: margin, y, size: 9, font, color: dark });
      y -= 14;
    }
  }
  y -= 16;

  const note = safe(`${c.guaranteeTitle}: ${c.guarantee(fmtDate(expiryDate))}`);
  const noteWidth = pageW - 2 * margin;
  let line = '';
  for (const w of note.split(' ')) {
    const test = line ? line + ' ' + w : w;
    if (font.widthOfTextAtSize(test, 9) > noteWidth) {
      page.drawText(line, { x: margin, y, size: 9, font, color: gray });
      y -= 14;
      line = w;
    } else {
      line = test;
    }
  }
  if (line) { page.drawText(line, { x: margin, y, size: 9, font, color: gray }); y -= 14; }

  y -= 8;
  page.drawText(safe(`${c.call}: (305) 786-0145`), { x: margin, y, size: 10, font: bold, color: navy });
  y -= 14;
  page.drawText('EZPZ Windows · info@ezpzwindows.com · ezpzwindows.com', { x: margin, y, size: 9, font, color: gray });

  return await pdf.save();
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    });
  }

  try {
    const { quoteId, pdfBase64: clientPdf, updated } = await req.json();
    if (!quoteId) throw new Error('Missing quoteId');

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

    // Fetch quote + items
    const { data: quote, error: qErr } = await supabase
      .from('quotes')
      .select('*')
      .eq('id', quoteId)
      .single();
    if (qErr) throw qErr;

    const { data: items } = await supabase
      .from('quote_items')
      .select('*')
      .eq('quote_id', quoteId)
      .order('sort_order');

    const lang: Lang = quote.language === 'es' ? 'es' : 'en';
    const c = COPY[lang];

    // Items are listed without prices — the customer only ever sees the total.
    const itemRows = (items ?? [])
      .map((li: any) => `
          <tr>
            <td style="padding:10px 12px;border-bottom:1px solid #f3f4f6;">${itemName(li, lang)}</td>
            <td style="padding:10px 12px;border-bottom:1px solid #f3f4f6;text-align:center;white-space:nowrap;">${itemSize(li)}</td>
            <td style="padding:10px 12px;border-bottom:1px solid #f3f4f6;text-align:center;">${li.quantity}</td>
          </tr>`)
      .join('');

    const hasTotal = quote.total > 0;
    const totalDisplay = hasTotal ? money(quote.total) : c.custom;
    const discount = Number(quote.discount_amount ?? 0);
    const unpriced = (items ?? []).filter((li: any) => !(li.line_total > 0)).length;

    const expiryDate = new Date(quote.created_at);
    expiryDate.setDate(expiryDate.getDate() + 5);
    const fmtDate = (d: Date) =>
      d.toLocaleDateString(c.locale, { timeZone: 'America/New_York', month: 'long', day: 'numeric', year: 'numeric' });

    const html = `
<!DOCTYPE html>
<html lang="${lang}">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <div style="max-width:600px;margin:32px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.06);">

    <!-- Header -->
    <div style="background:linear-gradient(135deg,#1e3a5f,#2d5a8e);padding:40px 32px;text-align:center;">
      <img src="https://ezpzwindows.com/logo.svg" alt="EZPZ Windows" style="width:48px;height:50px;margin-bottom:12px;" />
      <div style="font-size:13px;color:#93c5fd;letter-spacing:0.05em;text-transform:uppercase;margin-bottom:8px;">EZPZ Windows</div>
      <h1 style="color:#fff;margin:0 0 8px;font-size:28px;font-weight:800;">${updated ? c.readyUpdated : c.ready}</h1>
      <div style="font-size:14px;color:#93c5fd;">${c.quoteNo}${quote.quote_number}</div>
      <div style="margin-top:20px;background:rgba(255,255,255,0.1);border-radius:12px;padding:16px 24px;display:inline-block;">
        <div style="font-size:12px;color:#93c5fd;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px;">${c.totalLabel}</div>
        <div style="font-size:${hasTotal ? 34 : 18}px;font-weight:900;color:#f59e0b;">${totalDisplay}</div>
        ${hasTotal ? `<div style="font-size:12px;color:#e5e7eb;margin-top:6px;">${c.includes}</div>` : ''}
        ${hasTotal && discount > 0 ? `<div style="font-size:12px;color:#6ee7b7;margin-top:6px;">${c.promo(quote.promo_code ?? '', money(discount))}</div>` : ''}
        <div style="font-size:12px;color:#93c5fd;margin-top:6px;">${c.validUntil} ${fmtDate(expiryDate)}</div>
      </div>
    </div>

    ${hasTotal && unpriced > 0 ? `
    <div style="padding:16px 32px;background:#eff6ff;border-bottom:1px solid #f3f4f6;font-size:13px;color:#1e3a5f;">${c.unpriced(unpriced)}</div>` : ''}

    <!-- Client Info -->
    <div style="padding:28px 32px;border-bottom:1px solid #f3f4f6;">
      <h2 style="margin:0 0 16px;font-size:16px;color:#111827;">${c.projectDetails}</h2>
      <table style="width:100%;border-collapse:collapse;font-size:14px;color:#374151;">
        <tr>
          <td style="padding:4px 0;color:#9ca3af;width:130px;">${c.client}</td>
          <td style="padding:4px 0;font-weight:600;">${quote.client_first_name} ${quote.client_last_name}</td>
        </tr>
        <tr>
          <td style="padding:4px 0;color:#9ca3af;">${c.phone}</td>
          <td style="padding:4px 0;">${quote.client_phone}</td>
        </tr>
        <tr>
          <td style="padding:4px 0;color:#9ca3af;">${c.property}</td>
          <td style="padding:4px 0;">${quote.client_address ? `${quote.client_address}, ` : ''}${quote.client_city ?? ''} ${quote.client_zip ?? ''}</td>
        </tr>
        ${quote.frame_color ? `
        <tr>
          <td style="padding:4px 0;color:#9ca3af;">${c.frameColor}</td>
          <td style="padding:4px 0;">${c.frame[quote.frame_color] ?? quote.frame_color}</td>
        </tr>` : ''}
      </table>
    </div>

    <!-- Selection (no prices) -->
    <div style="padding:28px 32px;border-bottom:1px solid #f3f4f6;">
      <h2 style="margin:0 0 16px;font-size:16px;color:#111827;">${c.selection}</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <thead>
          <tr style="background:#f9fafb;color:#6b7280;">
            <th style="padding:10px 12px;text-align:left;font-weight:600;">${c.item}</th>
            <th style="padding:10px 12px;text-align:center;font-weight:600;">${c.size}</th>
            <th style="padding:10px 12px;text-align:center;font-weight:600;">${c.qty}</th>
          </tr>
        </thead>
        <tbody style="color:#374151;">
          ${itemRows}
        </tbody>
      </table>

      ${hasTotal ? `
      <div style="margin-top:20px;padding:16px 18px;border:2px solid #1e3a5f;border-radius:12px;">
        <div style="font-size:18px;font-weight:800;color:#1e3a5f;">${c.totalLabel}: ${totalDisplay}</div>
        <div style="font-size:13px;color:#6b7280;margin-top:4px;">${c.includes}</div>
      </div>` : ''}
    </div>

    <!-- Guarantee -->
    <div style="padding:24px 32px;background:#fffbeb;border-bottom:1px solid #f3f4f6;">
      <div style="font-size:14px;color:#92400e;">
        <strong>${c.guaranteeTitle}</strong> — ${c.guarantee(fmtDate(expiryDate))}
      </div>
    </div>

    <!-- CTA -->
    <div style="padding:32px;text-align:center;">
      <a href="tel:+13057860145" style="display:inline-block;background:#1e3a5f;color:#fff;text-decoration:none;padding:14px 32px;border-radius:12px;font-weight:700;font-size:15px;margin-bottom:16px;">
        ${c.call}: (305) 786-0145
      </a>
      <div style="font-size:12px;color:#9ca3af;margin-top:8px;">
        ${c.footer}
      </div>
    </div>
  </div>
</body>
</html>`;

    // Prefer the client-generated PDF (uses the admin layout w/ product thumbnails).
    // Fall back to the server-side pdf-lib version if the client couldn't produce one.
    let pdfBase64: string | null = clientPdf ?? null;
    if (!pdfBase64) {
      try {
        const pdfBytes = await generateQuotePdf(quote, items ?? [], lang);
        pdfBase64 = encodeBase64(pdfBytes);
      } catch (pdfErr) {
        console.error('PDF generation failed:', pdfErr);
      }
    }

    // Send via Resend
    let resendStatus: number | null = null;
    let resendResponse: unknown = null;
    let resendOk = false;
    if (RESEND_API_KEY) {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'EZPZ Windows <info@ezpzwindows.com>',
          to: [quote.client_email],
          bcc: ['info@ezpzwindows.com'],
          reply_to: 'info@ezpzwindows.com',
          subject: updated ? c.subjectUpdated(quote.quote_number) : c.subject(quote.quote_number),
          html,
          ...(pdfBase64 ? {
            attachments: [{
              filename: `${quote.quote_number}.pdf`,
              content: pdfBase64,
            }],
          } : {}),
        }),
      });
      resendStatus = r.status;
      resendOk = r.ok;
      try { resendResponse = await r.json(); } catch { resendResponse = await r.text(); }
      if (!r.ok) {
        console.error('Resend error:', resendStatus, resendResponse);
      } else {
        console.log('Resend ok:', resendResponse);
      }

      // Only mark sent on success
      if (r.ok) {
        await supabase
          .from('quotes')
          .update({ status: 'sent', email_sent_at: new Date().toISOString() })
          .eq('id', quoteId);
      }
    } else {
      console.warn('RESEND_API_KEY not set — skipping email send');
    }

    return new Response(JSON.stringify({ success: resendOk, resendStatus, resendResponse }), {
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }
});
