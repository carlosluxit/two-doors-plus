import { useEffect, useState } from 'react';
import { X, Phone, Check, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLang } from '../i18n';
import { PHONE_DISPLAY, PHONE_HREF } from '../lib/contact';

// Stored values stay in English so the team reads every lead the same way
const INTERESTS = [
  { value: 'Windows', key: 'callback.interestWindows' },
  { value: 'Doors', key: 'callback.interestDoors' },
  { value: 'Sliding Doors', key: 'callback.interestSliding' },
];

const inputClass = 'w-full border border-border rounded-lg px-3 py-2.5 text-sm text-primary bg-white focus:border-accent outline-none';

export default function CallbackModal({ onClose }) {
  const { t, lang } = useLang();
  const [form, setForm] = useState({ name: '', phone: '', interest: '', question: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | sending | sent | error

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = t('callback.errName');
    if (form.phone.replace(/\D/g, '').length < 10) next.phone = t('callback.errPhone');
    if (!form.interest) next.interest = t('callback.errInterest');
    setErrors(next);
    if (Object.keys(next).length) return;

    setStatus('sending');
    const message = [
      'CALLBACK REQUEST',
      `Product interest: ${form.interest}`,
      `Language: ${lang === 'es' ? 'Spanish' : 'English'}`,
      form.question.trim() ? `Question: ${form.question.trim()}` : null,
    ].filter(Boolean).join('\n');

    const { error } = await supabase.from('contact_messages').insert([
      { name: form.name.trim(), email: '', phone: form.phone.trim(), message },
    ]);
    setStatus(error ? 'error' : 'sent');
    if (error) console.error('Callback request failed:', error);
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-primary/60 flex items-end sm:items-center justify-center sm:p-4 animate-fade-in"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="callback-title"
        className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-3 px-5 pt-5">
          <h2 id="callback-title" className="text-lg font-bold text-primary">{t('callback.title')}</h2>
          <button type="button" onClick={onClose} aria-label={t('common.close')} className="p-1 -mr-1 text-muted hover:text-primary cursor-pointer">
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        {status === 'sent' ? (
          <div className="px-5 pb-6 pt-4 text-center">
            <div className="w-14 h-14 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check className="w-6 h-6 text-success" strokeWidth={2} />
            </div>
            <h3 className="text-base font-semibold text-primary mb-1.5">{t('callback.sentTitle')}</h3>
            <p className="text-sm text-muted mb-6">{t('callback.sentBody', { name: form.name.trim().split(' ')[0] })}</p>
            <button type="button" onClick={onClose} className="w-full bg-amber-400 text-primary py-2.5 rounded-lg text-sm font-bold hover:bg-amber-300 shadow-lg shadow-amber-400/30 cursor-pointer">
              {t('common.done')}
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="px-5 pb-5 pt-2">
            <p className="text-sm text-muted leading-relaxed mb-4">
              {t('callback.intro')}{' '}
              <a href={PHONE_HREF} className="inline-flex items-center gap-1 font-semibold text-primary whitespace-nowrap hover:text-accent">
                <Phone className="w-3.5 h-3.5" strokeWidth={1.75} />{PHONE_DISPLAY}
              </a>
            </p>

            <div className="space-y-3.5">
              <Field label={t('callback.name')} error={errors.name} htmlFor="cb-name">
                <input id="cb-name" type="text" autoComplete="name" value={form.name} onChange={set('name')} className={inputClass} />
              </Field>
              <Field label={t('callback.phone')} error={errors.phone} htmlFor="cb-phone">
                <input id="cb-phone" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} placeholder="(305) 555-0100" className={inputClass} />
              </Field>
              <Field label={t('callback.interest')} error={errors.interest} htmlFor="cb-interest">
                <select id="cb-interest" value={form.interest} onChange={set('interest')} className={`${inputClass} cursor-pointer`}>
                  <option value="" disabled>{t('callback.interestPlaceholder')}</option>
                  {INTERESTS.map(({ value, key }) => (
                    <option key={value} value={value}>{t(key)}</option>
                  ))}
                </select>
              </Field>
              <Field label={t('callback.question')} optional={t('common.optional')} htmlFor="cb-question">
                <textarea id="cb-question" rows={3} value={form.question} onChange={set('question')} className={`${inputClass} resize-none`} />
              </Field>
            </div>

            {status === 'error' && (
              <p role="alert" className="text-xs text-danger mt-3">{t('callback.errSend', { phone: PHONE_DISPLAY })}</p>
            )}

            <button
              type="submit"
              disabled={status === 'sending'}
              className="mt-5 w-full bg-amber-400 text-primary py-3 rounded-lg text-sm font-bold hover:bg-amber-300 shadow-lg shadow-amber-400/30 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
            >
              {status === 'sending' && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />}
              {status === 'sending' ? t('callback.sending') : t('callback.submit')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function Field({ label, optional, error, htmlFor, children }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-xs font-semibold text-primary mb-1">
        {label}
        {optional && <span className="ml-1.5 font-normal text-muted">({optional})</span>}
      </label>
      {children}
      {error && <p role="alert" className="text-[11px] text-danger mt-1">{error}</p>}
    </div>
  );
}
