import { useLang } from '../i18n';
import LanguageToggle from './LanguageToggle';

const H3 = 'font-semibold text-gray-700 mt-6 mb-2';
const P = 'text-gray-600 leading-relaxed mb-4';

function MailLink({ address }) {
  return (
    <a href={`mailto:${address}`} className="text-blue-600 underline">
      {address}
    </a>
  );
}

export default function TermsConditions() {
  const { t } = useLang();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Logo Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <a href="/" className="flex items-center gap-2.5">
            <img src="/logo.svg" alt="EZPZ Windows" className="w-10 h-11" />
            <div className="text-left">
              <span className="text-lg font-semibold tracking-tight text-primary">EZPZ Windows</span>
              <p className="text-[11px] text-muted hidden sm:block tracking-wide uppercase">{t('terms.tagline')}</p>
            </div>
          </a>
          <LanguageToggle />
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{t('terms.title')}</h1>
        <p className="text-sm text-gray-500 mb-8">{t('terms.effectiveDate')}</p>

        {/* General Terms */}
        <section className="mb-10">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">{t('terms.offers.heading')}</h2>

          <h3 className={H3}>{t('terms.disclaimer.title')}</h3>
          <p className={P}>{t('terms.disclaimer.body')}</p>

          <h3 className={H3}>{t('terms.financing.title')}</h3>
          <p className={P}>{t('terms.financing.body')}</p>

          <h3 className={H3}>{t('terms.thirdParty.title')}</h3>
          <p className={P}>
            {t('terms.thirdParty.body')}{' '}
            <strong>{t('terms.thirdParty.bold')}</strong>
          </p>
        </section>

        {/* Calling and Messaging */}
        <section className="mb-10">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">{t('terms.calling.heading')}</h2>

          <p className={P}>{t('terms.calling.intro')}</p>

          <p className={P}>
            <strong>{t('terms.calling.acceptBold')}</strong>{' '}
            {t('terms.calling.acceptRest')}
          </p>

          <h3 className={H3}>{t('terms.consent.title')}</h3>
          <p className={P}>
            {t('terms.consent.before')}{' '}
            <MailLink address="info@ezpzwindows.com" />
            {t('terms.consent.after')}
          </p>

          <h3 className={H3}>{t('terms.modification.title')}</h3>
          <p className={P}>{t('terms.modification.body')}</p>

          <h3 className={H3}>{t('terms.optIn.title')}</h3>
          <p className={P}>{t('terms.optIn.body')}</p>

          <h3 className={H3}>{t('terms.optOut.title')}</h3>
          <p className={P}>
            {t('terms.optOut.before')}{' '}
            <MailLink address="info@ezpzwindows.com" />{' '}
            {t('terms.optOut.after')}
          </p>

          <p className={P}>{t('terms.optOut.body2')}</p>

          <h3 className={H3}>{t('terms.indemnify.title')}</h3>
          <p className="text-gray-600 leading-relaxed mb-4 uppercase font-medium text-sm">{t('terms.indemnify.body')}</p>

          <h3 className={H3}>{t('terms.program.title')}</h3>
          <p className={P}>{t('terms.program.body')}</p>

          <h3 className={H3}>{t('terms.cost.title')}</h3>
          <p className={P}>{t('terms.cost.body')}</p>

          <h3 className={H3}>{t('terms.support.title')}</h3>
          <p className={P}>
            {t('terms.support.before')}{' '}
            <MailLink address="info@ezpzwindows.com" />
            {t('terms.support.after')}
          </p>

          <h3 className={H3}>{t('terms.warranty.title')}</h3>
          <p className={P}>{t('terms.warranty.body')}</p>
        </section>

        {/* Dispute Resolution */}
        <section className="mb-10">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">{t('terms.dispute.heading')}</h2>

          <p className={P}>{t('terms.dispute.intro')}</p>

          <h3 className={H3}>{t('terms.informal.title')}</h3>
          <p className={P}>
            {t('terms.informal.before')}{' '}
            <MailLink address="legal@ezpzwindows.com" />{' '}
            {t('terms.informal.after')}
          </p>

          <h3 className={H3}>{t('terms.arbitrate.title')}</h3>
          <p className={P}>{t('terms.arbitrate.p1')}</p>
          <p className={P}>{t('terms.arbitrate.p2')}</p>
          <p className={P}>{t('terms.arbitrate.p3')}</p>
          <p className={P}>{t('terms.arbitrate.p4')}</p>
        </section>

        {/* General Provisions */}
        <section className="mb-10">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">{t('terms.general.heading')}</h2>

          <h3 className={H3}>{t('terms.severability.title')}</h3>
          <p className={P}>{t('terms.severability.body')}</p>

          <h3 className={H3}>{t('terms.truthful.title')}</h3>
          <p className={P}>{t('terms.truthful.body')}</p>

          <h3 className={H3}>{t('terms.misc.title')}</h3>
          <p className={P}>{t('terms.misc.p1')}</p>
          <p className={P}>{t('terms.misc.p2')}</p>
        </section>

        {/* Contact */}
        <section className="mb-10 p-6 bg-white rounded-lg border border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">{t('terms.contact.heading')}</h2>
          <p className="text-gray-600 leading-relaxed">
            {t('terms.contact.body')}{' '}
            <MailLink address="info@ezpzwindows.com" />
          </p>
        </section>

        <footer className="text-center text-sm text-gray-400 pt-8 border-t border-gray-200">
          {t('terms.footer.rights', { year: new Date().getFullYear() })}
        </footer>
      </div>
    </div>
  );
}
