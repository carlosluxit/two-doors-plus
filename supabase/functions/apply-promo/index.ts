import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Validates a promo code against public.promo_codes and applies it to a quote.
// Codes and discount rules live only in the database (managed by the owner) —
// nothing about them is shipped to the browser.
//
// Request:  { quoteId, code }
// Response: { ok: true, code, discount, total }
//        or { ok: false, reason: 'invalid' | 'expired' | 'already_applied' }

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...CORS } });

const round2 = (n: number) => Math.round(n * 100) / 100;

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });

  try {
    const { quoteId, code: rawCode } = await req.json();
    const code = String(rawCode ?? '').trim().toUpperCase();
    if (!quoteId || !code || code.length > 32) return json({ ok: false, reason: 'invalid' });

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

    const { data: quote, error: qErr } = await supabase
      .from('quotes')
      .select('id, total, promo_code, created_at')
      .eq('id', quoteId)
      .maybeSingle();
    if (qErr) throw qErr;
    if (!quote || !(quote.total > 0)) return json({ ok: false, reason: 'invalid' });
    if (quote.promo_code) return json({ ok: false, reason: 'already_applied' });

    // Only a quote that was just issued can take a code
    if (Date.now() - new Date(quote.created_at).getTime() > 24 * 60 * 60 * 1000) {
      return json({ ok: false, reason: 'expired' });
    }

    const { data: promo, error: pErr } = await supabase
      .from('promo_codes')
      .select('code, discount_type, discount_value, active, starts_at, expires_at, max_uses, uses')
      .eq('code', code)
      .maybeSingle();
    if (pErr) throw pErr;
    if (!promo || !promo.active) return json({ ok: false, reason: 'invalid' });

    const now = Date.now();
    if (promo.starts_at && new Date(promo.starts_at).getTime() > now) return json({ ok: false, reason: 'invalid' });
    if (promo.expires_at && new Date(promo.expires_at).getTime() < now) return json({ ok: false, reason: 'expired' });
    if (promo.max_uses != null && promo.uses >= promo.max_uses) return json({ ok: false, reason: 'expired' });

    const original = Number(quote.total);
    const rawDiscount = promo.discount_type === 'percent'
      ? original * (Number(promo.discount_value) / 100)
      : Number(promo.discount_value);
    const discount = round2(Math.min(Math.max(rawDiscount, 0), original));
    const total = round2(original - discount);

    // `.is('promo_code', null)` makes a double submit a no-op instead of a double discount
    const { data: updated, error: uErr } = await supabase
      .from('quotes')
      .update({ promo_code: promo.code, discount_amount: discount, total })
      .eq('id', quoteId)
      .is('promo_code', null)
      .select('id');
    if (uErr) throw uErr;
    if (!updated?.length) return json({ ok: false, reason: 'already_applied' });

    await supabase.from('promo_codes').update({ uses: promo.uses + 1 }).eq('code', promo.code);

    return json({ ok: true, code: promo.code, discount, total });
  } catch (err) {
    console.error('apply-promo error:', err);
    return json({ ok: false, error: String(err) }, 500);
  }
});
