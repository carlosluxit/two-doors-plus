import { useLang } from '../i18n';

export default function LanguageToggle() {
  const { lang, setLang, t } = useLang();
  return (
    <div role="group" aria-label={t('header.language')} className="inline-flex rounded-md border border-border overflow-hidden text-[11px] font-semibold">
      {['en', 'es'].map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          title={code === 'en' ? 'English' : 'Español'}
          className={`px-2 py-1.5 uppercase tracking-wide transition-colors cursor-pointer ${
            lang === code ? 'bg-primary text-white' : 'bg-white text-muted hover:text-primary'
          }`}
        >
          {code}
        </button>
      ))}
    </div>
  );
}
