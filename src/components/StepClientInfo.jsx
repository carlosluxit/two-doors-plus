import { useQuote, useQuoteDispatch } from '../context/QuoteContext';
import { useLang } from '../i18n';
import { ArrowRight, ArrowLeft, Lock, User, Mail, Phone, MapPin } from 'lucide-react';

export default function StepClientInfo() {
  const state = useQuote();
  const dispatch = useQuoteDispatch();
  const { t } = useLang();
  const { clientInfo } = state;

  const update = (field, value) => {
    dispatch({ type: 'SET_CLIENT_INFO', info: { [field]: value } });
  };

  const canProceed =
    clientInfo.firstName.trim() &&
    clientInfo.lastName.trim() &&
    clientInfo.email.trim() &&
    clientInfo.phone.trim() &&
    clientInfo.address.trim() &&
    clientInfo.city.trim() &&
    clientInfo.zip.trim();

  return (
    <div className="max-w-lg mx-auto px-5 py-14 animate-fade-in">
      <h2 className="text-2xl font-semibold text-primary text-center mb-2">
        {t('client.title')}
      </h2>
      <p className="text-base text-muted text-center mb-3">
        {t('client.subtitle')}
      </p>
      <div className="flex items-center justify-center gap-2 mb-10 text-xs text-success">
        <Lock className="w-4 h-4 flex-shrink-0" strokeWidth={1.5} />
        <span>{t('client.privacy')}</span>
      </div>

      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <InputField icon={User} label={t('client.firstName')} value={clientInfo.firstName} onChange={(v) => update('firstName', v)} placeholder={t('client.placeholder.firstName')} />
          <InputField icon={User} label={t('client.lastName')} value={clientInfo.lastName} onChange={(v) => update('lastName', v)} placeholder={t('client.placeholder.lastName')} />
        </div>
        <InputField icon={Mail} label={t('client.email')} type="email" value={clientInfo.email} onChange={(v) => update('email', v)} placeholder={t('client.placeholder.email')} />
        <InputField icon={Phone} label={t('client.phone')} type="tel" value={clientInfo.phone} onChange={(v) => update('phone', v)} placeholder="(786) 555-1234" />
        <InputField icon={MapPin} label={t('client.address')} value={clientInfo.address} onChange={(v) => update('address', v)} placeholder="123 Ocean Drive" />
        <div className="grid grid-cols-2 gap-3">
          <InputField icon={MapPin} label={t('client.city')} value={clientInfo.city} onChange={(v) => update('city', v)} placeholder="Miami" />
          <InputField label={t('client.zip')} value={clientInfo.zip} onChange={(v) => update('zip', v)} placeholder="33139" maxLength={5} />
        </div>
      </div>

      <div className="flex items-center justify-between mt-10">
        <button
          onClick={() => dispatch({ type: 'PREV_STEP' })}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm text-muted hover:text-primary hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.5} /> {t('common.back')}
        </button>
        <button
          disabled={!canProceed}
          onClick={() => dispatch({ type: 'NEXT_STEP' })}
          className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold tracking-wide transition-all cursor-pointer ${
            canProceed
              ? 'bg-amber-400 text-primary hover:bg-amber-300 shadow-lg shadow-amber-400/30'
              : 'bg-slate-100 text-slate-300 cursor-not-allowed'
          }`}
        >
          {t('common.continue')} <ArrowRight className="w-4 h-4" strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}

function InputField({ icon: Icon, label, type = 'text', value, onChange, placeholder, maxLength }) {
  return (
    <div>
      <label className="text-xs font-medium text-slate-600 uppercase tracking-wide block mb-2">{label}</label>
      <div className="relative">
        {Icon && (
          <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" strokeWidth={1.5} />
        )}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          maxLength={maxLength}
          className={`w-full border border-border rounded-lg py-3.5 text-base focus:border-accent focus:ring-1 focus:ring-accent/20 outline-none transition-all placeholder:text-slate-400 ${
            Icon ? 'pl-11 pr-4' : 'px-4'
          }`}
        />
      </div>
    </div>
  );
}
