import { useRef, useState } from 'react';
import { useQuote, useQuoteDispatch } from '../context/QuoteContext';
import { useLang } from '../i18n';
import { invokeFunction } from '../lib/functions';
import { ArrowLeft, Mail, MessageSquare, Check, Loader2, Lock } from 'lucide-react';

const EMPTY_CODE = ['', '', '', '', '', ''];

// Map what the OTP functions answer to a message key
function sendErrorKey({ data, status }) {
  if (status === 429) return 'verify.errRate';
  if (/invalid email/i.test(data?.error || '')) return 'verify.errEmail';
  return 'verify.errSend';
}

function verifyErrorKey({ data, status }) {
  const msg = data?.error || '';
  if (status === 429 || /too many/i.test(msg)) return 'verify.errTooMany';
  if (/incorrect/i.test(msg)) return 'verify.errIncorrect';
  if (/no active code/i.test(msg)) return 'verify.errExpired';
  return 'verify.errGeneric';
}

export default function StepVerification() {
  const state = useQuote();
  const dispatch = useQuoteDispatch();
  const { t, lang } = useLang();
  const [code, setCode] = useState(EMPTY_CODE);
  const [method, setMethod] = useState('email'); // sms disabled for now
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [resent, setResent] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [errorKey, setErrorKey] = useState('');
  const inputs = useRef([]);

  const email = state.clientInfo.email;

  const sendCode = async ({ isResend = false } = {}) => {
    setErrorKey('');
    setResent(false);
    setSending(true);
    const res = await invokeFunction('send-otp', { email, lang });
    setSending(false);
    if (res.error || res.data?.error) {
      setErrorKey(sendErrorKey(res));
      return;
    }
    setSent(true);
    setCode(EMPTY_CODE);
    setResent(isResend);
    setTimeout(() => inputs.current[0]?.focus(), 50);
  };

  const fillFrom = (index, digits) => {
    const next = [...code];
    digits.split('').forEach((d, i) => { if (index + i < 6) next[index + i] = d; });
    setCode(next);
    inputs.current[Math.min(5, index + digits.length)]?.focus();
  };

  const handleCodeChange = (index, raw) => {
    const digits = raw.replace(/\D/g, '');
    setErrorKey('');
    if (!digits) {
      const next = [...code];
      next[index] = '';
      setCode(next);
      return;
    }
    // Typing over a filled box sends both characters — keep the new one
    fillFrom(index, digits.length === 2 && code[index] ? digits.slice(-1) : digits);
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) inputs.current[index - 1]?.focus();
    if (e.key === 'Enter') verifyCode();
  };

  const verifyCode = async () => {
    const fullCode = code.join('');
    if (fullCode.length !== 6) {
      setErrorKey('verify.errMissing');
      return;
    }
    setErrorKey('');
    setResent(false);
    setVerifying(true);
    const res = await invokeFunction('verify-otp', { email, code: fullCode });
    setVerifying(false);
    if (res.error || !res.data?.ok) {
      setErrorKey(verifyErrorKey(res));
      return;
    }
    setVerified(true);
    dispatch({ type: 'SET_VERIFICATION_CODE', code: fullCode });
    dispatch({ type: 'SET_VERIFIED' });
    setTimeout(() => dispatch({ type: 'SET_STEP', step: 8 }), 1200);
  };

  const maskedEmail = email ? email.replace(/(.{2}).*(@.*)/, '$1***$2') : '';
  const maskedPhone = state.clientInfo.phone ? '***-***-' + state.clientInfo.phone.slice(-4) : '';

  if (verified) {
    return (
      <div className="max-w-sm mx-auto px-5 py-20 text-center animate-fade-in">
        <div className="w-16 h-16 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-5">
          <Check className="w-7 h-7 text-success" strokeWidth={2} />
        </div>
        <h2 className="text-lg font-semibold text-primary mb-1.5">{t('verify.verified')}</h2>
        <p className="text-sm text-muted">{t('verify.generating')}</p>
        <div className="mt-6">
          <div className="w-40 h-1 bg-slate-100 rounded-full mx-auto overflow-hidden">
            <div className="h-full bg-accent rounded-full animate-subtle-pulse" style={{ width: '70%' }} />
          </div>
        </div>
      </div>
    );
  }

  const yellow = 'w-full bg-amber-400 text-primary py-2.5 rounded-lg text-sm font-bold hover:bg-amber-300 shadow-lg shadow-amber-400/30 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2';

  return (
    <div className="max-w-sm mx-auto px-5 py-14 animate-fade-in">
      <h2 className="text-xl font-semibold text-primary text-center mb-1.5">{t('verify.title')}</h2>
      <p className="text-sm text-muted text-center mb-6">{t('verify.subtitle')}</p>

      <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-accent/20 bg-accent/5 mb-8 text-xs text-slate-700">
        <Lock className="w-3.5 h-3.5 text-accent flex-shrink-0" strokeWidth={1.75} />
        <span>{t('verify.locked')}</span>
      </div>

      {!sent ? (
        <>
          <div className="space-y-2.5 mb-8">
            {[
              { id: 'email', icon: Mail, detail: maskedEmail, disabled: false },
              { id: 'sms', icon: MessageSquare, detail: maskedPhone, disabled: true },
            ].map(({ id, icon: Icon, detail, disabled }) => (
              <button
                key={id}
                type="button"
                onClick={() => !disabled && setMethod(id)}
                disabled={disabled}
                className={`w-full flex items-center gap-3.5 p-3.5 rounded-lg border text-left transition-all ${
                  disabled
                    ? 'opacity-50 cursor-not-allowed border-border'
                    : method === id
                    ? 'border-accent bg-accent/5 cursor-pointer'
                    : 'border-border hover:border-slate-300 cursor-pointer'
                }`}
              >
                <Icon className={`w-4 h-4 ${method === id && !disabled ? 'text-accent' : 'text-muted'}`} strokeWidth={1.5} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-primary">
                    {t(`verify.method.${id}`)}
                    {disabled && <span className="ml-2 text-[10px] font-normal text-muted">{t('verify.comingSoon')}</span>}
                  </div>
                  <div className="text-xs text-muted truncate">{detail}</div>
                </div>
              </button>
            ))}
          </div>

          {errorKey && <p role="alert" className="text-center text-xs text-danger mb-3">{t(errorKey)}</p>}

          <button type="button" onClick={() => sendCode()} disabled={sending} className={yellow}>
            {sending && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />}
            {sending ? t('verify.sending') : t('verify.send')}
          </button>
        </>
      ) : (
        <>
          <p className="text-center text-xs text-muted mb-6">
            {t('verify.sentTo')}{' '}
            <span className="font-medium text-primary">{maskedEmail}</span>
          </p>

          <div className="flex justify-center gap-2 mb-4">
            {code.map((digit, i) => (
              <input
                key={i}
                ref={(el) => { inputs.current[i] = el; }}
                type="text"
                inputMode="numeric"
                autoComplete={i === 0 ? 'one-time-code' : 'off'}
                aria-label={t('verify.digit', { n: i + 1 })}
                maxLength={6}
                value={digit}
                onChange={(e) => handleCodeChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                onFocus={(e) => e.target.select()}
                disabled={verifying}
                className={`w-10 h-12 text-center text-lg font-semibold border rounded-md focus:border-accent outline-none transition-colors disabled:opacity-60 ${
                  errorKey ? 'border-danger' : 'border-border'
                }`}
              />
            ))}
          </div>

          {errorKey && <p role="alert" className="text-center text-xs text-danger mb-4">{t(errorKey)}</p>}
          {resent && !errorKey && <p role="status" className="text-center text-xs text-success mb-4">{t('verify.resent')}</p>}

          <button type="button" onClick={verifyCode} disabled={verifying} className={yellow}>
            {verifying && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />}
            {verifying ? t('verify.verifying') : t('verify.submit')}
          </button>

          <button
            type="button"
            onClick={() => sendCode({ isResend: true })}
            disabled={sending || verifying}
            className="w-full text-center text-xs text-muted mt-4 hover:text-primary cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
          >
            {sending && <Loader2 className="w-3 h-3 animate-spin" strokeWidth={2} />}
            {sending ? t('verify.sending') : t('verify.resend')}
          </button>
        </>
      )}

      <div className="mt-10">
        <button
          type="button"
          onClick={() => dispatch({ type: 'PREV_STEP' })}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm text-muted hover:text-primary hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.5} /> {t('common.back')}
        </button>
      </div>
    </div>
  );
}
