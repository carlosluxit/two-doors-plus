import { supabase } from './supabase';

/**
 * Invoke an edge function and always get back { data, error, status }.
 * supabase-js hides the JSON body of non-2xx responses behind a generic
 * "non-2xx status code" error — this digs the body out so callers can show
 * the real reason (wrong code, expired code, rejected promo…).
 */
export async function invokeFunction(name, body) {
  try {
    const { data, error } = await supabase.functions.invoke(name, { body });
    if (!error) return { data, error: null, status: 200 };
    const res = error.context;
    let payload = null;
    if (res && typeof res.json === 'function') {
      try { payload = await res.json(); } catch { /* not JSON */ }
    }
    return { data: payload, error, status: res?.status ?? 0 };
  } catch (error) {
    return { data: null, error, status: 0 };
  }
}
