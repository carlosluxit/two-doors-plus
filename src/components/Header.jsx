import { useState } from 'react';
import { Phone, MessageCircle } from 'lucide-react';
import { useQuote, useQuoteDispatch } from '../context/QuoteContext';
import { useLang } from '../i18n';
import { PHONE_DISPLAY, PHONE_HREF } from '../lib/contact';
import CallbackModal from './CallbackModal';
import LanguageToggle from './LanguageToggle';

export default function Header() {
  const state = useQuote();
  const dispatch = useQuoteDispatch();
  const { t } = useLang();
  const [callbackOpen, setCallbackOpen] = useState(false);

  const handleLogoClick = () => {
    if (state.step === 0) return;
    if (window.confirm(t('header.leaveConfirm'))) {
      dispatch({ type: 'RESET' });
    }
  };

  return (
    <header className="bg-white border-b border-border sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-3 sm:px-5 py-3 sm:py-3.5 flex items-center justify-between gap-2">
        <button onClick={handleLogoClick} className="flex items-center gap-2 sm:gap-2.5 cursor-pointer min-w-0">
          <img src="/logo.svg" alt="EZPZ Windows" className="w-9 h-10 sm:w-10 sm:h-11 flex-shrink-0" />
          <div className="text-left min-w-0">
            <h1 className="hidden min-[360px]:block text-base sm:text-lg font-semibold tracking-tight text-primary whitespace-nowrap">EZPZ Windows</h1>
            <p className="text-[11px] text-muted hidden md:block tracking-wide uppercase">{t('header.tagline')}</p>
          </div>
        </button>
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          <LanguageToggle />
          <button
            type="button"
            onClick={() => setCallbackOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg border border-primary text-primary text-xs sm:text-sm font-semibold hover:bg-primary hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <MessageCircle className="w-3.5 h-3.5 hidden sm:block" strokeWidth={1.75} />
            {t('header.contactUs')}
          </button>
          <a
            href={PHONE_HREF}
            aria-label={`${t('header.callUs')} ${PHONE_DISPLAY}`}
            className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-accent transition-colors"
          >
            <Phone className="w-4 h-4" strokeWidth={1.5} />
            <span className="hidden sm:inline whitespace-nowrap">{PHONE_DISPLAY}</span>
          </a>
        </div>
      </div>
      {callbackOpen && <CallbackModal onClose={() => setCallbackOpen(false)} />}
    </header>
  );
}
