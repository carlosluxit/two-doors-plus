import { useEffect } from 'react';
import { QuoteProvider, useQuote } from './context/QuoteContext';
import { PricingProvider } from './context/PricingContext';
import Header from './components/Header';
import ProgressBar from './components/ProgressBar';
import Landing from './components/Landing';
import StepProjectType from './components/StepProjectType';
import StepMeasureMethod from './components/StepMeasureMethod';
import StepQuoteMode from './components/StepQuoteMode';
import StepFrameColor from './components/StepFrameColor';
import StepMeasurements from './components/StepMeasurements';
import StepClientInfo from './components/StepClientInfo';
import StepVerification from './components/StepVerification';
import StepQuote from './components/StepQuote';
import AdminApp from './components/admin/AdminApp';
import TermsConditions from './components/TermsConditions';
import Contact from './components/Contact';
import { LanguageProvider } from './i18n';

function AppContent() {
  const state = useQuote();

  // Each step starts at the top of the page
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [state.step, state.detailPhase]);

  // Steps: 0=landing, 1=project type, 2=measure method, 3=quote mode, 4=frame color,
  // 5=items, 6=client info, 7=verify, 8=quote (pricing — only after verification)
  const renderStep = () => {
    switch (state.step) {
      case 0: return <Landing />;
      case 1: return <StepProjectType />;
      case 2: return <StepMeasureMethod />;
      case 3: return <StepQuoteMode />;
      case 4: return <StepFrameColor />;
      case 5: return <StepMeasurements />;
      case 6: return <StepClientInfo />;
      case 7: return <StepVerification />;
      case 8: return state.verified ? <StepQuote /> : <StepVerification />;
      default: return <Landing />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <ProgressBar currentStep={state.step} />
      <main>{renderStep()}</main>
    </div>
  );
}

function Routes() {
  if (window.location.pathname.startsWith('/admin')) return <AdminApp />;
  if (window.location.pathname === '/terms') return <TermsConditions />;
  if (window.location.pathname === '/contact') return <Contact />;

  return (
    <PricingProvider>
      <QuoteProvider>
        <AppContent />
      </QuoteProvider>
    </PricingProvider>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <Routes />
    </LanguageProvider>
  );
}
