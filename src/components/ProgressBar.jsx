import { Check } from 'lucide-react';
import { useLang } from '../i18n';

const STEPS = ['project', 'method', 'option', 'color', 'measure', 'details', 'verify', 'quote'];

export default function ProgressBar({ currentStep }) {
  const { t } = useLang();
  if (currentStep < 1 || currentStep > STEPS.length) return null;

  return (
    <div className="bg-white border-b border-border py-3 px-3 sm:px-4">
      <div className="max-w-xl mx-auto">
        <p className="sm:hidden text-center text-[10px] font-semibold uppercase tracking-wide text-accent mb-2">
          {t('progress.stepOf', { n: currentStep, total: STEPS.length })} · {t(`progress.${STEPS[currentStep - 1]}`)}
        </p>
        <div className="flex items-center">
          {STEPS.map((key, i) => {
            const stepNum = i + 1;
            const isComplete = currentStep > stepNum;
            const isCurrent = currentStep === stepNum;
            return (
              <div key={key} className={`flex items-center ${i < STEPS.length - 1 ? 'flex-1' : ''}`}>
                <div className="flex flex-col items-center">
                  <div
                    className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-[11px] sm:text-xs font-medium transition-all ${
                      isComplete
                        ? 'bg-primary text-white'
                        : isCurrent
                        ? 'bg-accent text-white'
                        : 'bg-slate-100 text-muted'
                    }`}
                  >
                    {isComplete ? <Check className="w-3.5 h-3.5" strokeWidth={2} /> : stepNum}
                  </div>
                  <span
                    className={`text-[9px] mt-1.5 tracking-wide uppercase hidden sm:block ${
                      isCurrent ? 'text-accent font-semibold' : isComplete ? 'text-primary' : 'text-muted'
                    }`}
                  >
                    {t(`progress.${key}`)}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div
                    className={`flex-1 min-w-1 h-px mx-1 sm:mx-1.5 sm:mb-5 ${
                      currentStep > stepNum ? 'bg-primary' : 'bg-slate-200'
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
