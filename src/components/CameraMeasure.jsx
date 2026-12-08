import { useState, useRef, useCallback } from 'react';
import Webcam from 'react-webcam';
import {
  X,
  Camera,
  RotateCcw,
  ChevronRight,
  Ruler,
  ArrowLeftRight,
  ArrowUpDown,
} from 'lucide-react';
import { useLang } from '../i18n';

export default function CameraMeasure({ onComplete, onCancel, itemType, measureFrom = 'inside' }) {
  const { t } = useLang();
  const webcamRef = useRef(null);
  const [step, setStep] = useState('guide');
  const [photo, setPhoto] = useState(null);
  const [widthWhole, setWidthWhole] = useState('');
  const [heightWhole, setHeightWhole] = useState('');
  const [cameraError, setCameraError] = useState(false);

  const capturePhoto = useCallback(() => {
    if (webcamRef.current) {
      const imageSrc = webcamRef.current.getScreenshot({ width: 1280, height: 960 });
      setPhoto(imageSrc);
      setStep('enter');
    }
  }, []);

  const totalWidth = parseInt(widthWhole) || 0;
  const totalHeight = parseInt(heightWhole) || 0;
  const canSubmit = totalWidth > 0 && totalHeight > 0;
  const isWindow = itemType === 'window';
  const isInside = measureFrom === 'inside';


  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-xl w-full max-w-md max-h-[95vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-border">
          <div className="flex items-center gap-2.5">
            <Ruler className="w-4 h-4 text-accent" strokeWidth={1.5} />
            <div>
              <h3 className="text-sm font-semibold text-primary">{t(isWindow ? 'camera.title.window' : 'camera.title.door')}</h3>
              <span className="text-[10px] font-medium text-muted uppercase tracking-wide">
                {t(isInside ? 'camera.subtitle.inside' : 'camera.subtitle.outside')}
              </span>
            </div>
          </div>
          <button onClick={onCancel} className="p-1.5 hover:bg-slate-50 rounded-lg cursor-pointer transition-colors">
            <X className="w-4 h-4 text-muted" strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 overflow-auto">
          {/* Guide */}
          {step === 'guide' && (
            <div className="p-4 space-y-4">
              <p className="text-xs text-muted text-center">
                {t(isInside ? 'camera.guide.inside' : 'camera.guide.outside')}
              </p>

              {isWindow ? (
                isInside ? (
                  <div className="space-y-2">
                    <img src="/inside_1.GIF" alt={t('camera.alt.wallToWall')} className="w-full rounded-lg" />
                    <img src="/inside2.GIF" alt={t('camera.alt.sillToTop')} className="w-full rounded-lg" />
                  </div>
                ) : (
                  <div className="space-y-2">
                    <img src="/outside_1.GIF" alt={t('camera.alt.edgeToEdge')} className="w-full rounded-lg" />
                    <img src="/outside_2.GIF" alt={t('camera.alt.sillToTop')} className="w-full rounded-lg" />
                  </div>
                )
              ) : (
                <div className="space-y-2">
                  <img src="/door_width.gif" alt={t('camera.alt.doorWidth')} className="w-full rounded-lg" />
                  <img src="/door_height.gif" alt={t('camera.alt.doorHeight')} className="w-full rounded-lg" />
                </div>
              )}

              <div className="space-y-2">
                <Tip icon={ArrowLeftRight} text={t(isInside ? 'camera.tip.widthInside' : 'camera.tip.widthOutside')} />
                <Tip icon={ArrowUpDown} text={t(isInside ? 'camera.tip.heightInside' : 'camera.tip.heightOutside')} />
              </div>

              <button
                onClick={() => setStep('camera')}
                className="w-full bg-amber-400 text-primary py-2.5 rounded-lg text-sm font-bold hover:bg-amber-300 shadow-lg shadow-amber-400/30 transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <Camera className="w-4 h-4" strokeWidth={1.5} /> {t(isWindow ? 'camera.takePhoto.window' : 'camera.takePhoto.door')}
              </button>
              <button
                onClick={() => setStep('enter')}
                className="w-full text-center text-xs text-muted hover:text-primary cursor-pointer py-1"
              >
                {t('camera.skipPhoto')}
              </button>
            </div>
          )}

          {/* Camera */}
          {step === 'camera' && (
            <div className="p-4">
              {cameraError ? (
                <div className="text-center py-12">
                  <Camera className="w-8 h-8 text-slate-300 mx-auto mb-3" strokeWidth={1.5} />
                  <p className="text-sm text-muted">{t('camera.notAvailable')}</p>
                  <button
                    onClick={() => setStep('enter')}
                    className="mt-4 text-accent text-xs font-medium hover:underline cursor-pointer"
                  >
                    {t('camera.enterManually')}
                  </button>
                </div>
              ) : (
                <>
                  <div className="relative rounded-lg overflow-hidden">
                    <Webcam
                      ref={webcamRef}
                      audio={false}
                      screenshotFormat="image/jpeg"
                      screenshotQuality={0.9}
                      className="w-full"
                      videoConstraints={{ facingMode: 'environment', width: 1280, height: 960 }}
                      onUserMediaError={() => setCameraError(true)}
                    />
                    <div className="absolute inset-0 pointer-events-none">
                      <div className="absolute inset-[15%] border border-white/40 border-dashed rounded-md" />
                      <div className="absolute bottom-3 left-0 right-0 text-center">
                        <span className="bg-black/50 text-white text-[11px] px-3 py-1 rounded-full">
                          {isWindow
                            ? t(isInside ? 'camera.align.windowInside' : 'camera.align.windowOutside')
                            : t(isInside ? 'camera.align.doorInside' : 'camera.align.doorOutside')}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={capturePhoto}
                    className="w-full mt-3 bg-amber-400 text-primary py-2.5 rounded-lg text-sm font-bold hover:bg-amber-300 shadow-lg shadow-amber-400/30 transition-colors cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Camera className="w-4 h-4" strokeWidth={1.5} /> {t('camera.snap')}
                  </button>
                </>
              )}
            </div>
          )}

          {/* Enter measurements */}
          {step === 'enter' && (
            <div className="p-4 space-y-3">
              {photo && (
                <div className="relative rounded-lg overflow-hidden bg-slate-50">
                  <img src={photo} alt={t('camera.alt.captured')} className="w-full max-h-[35vh] object-contain rounded-lg" />
                  <button
                    onClick={() => { setPhoto(null); setStep('camera'); }}
                    className="absolute top-2 right-2 bg-black/40 text-white p-1 rounded-md hover:bg-black/60 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                  <div className="absolute bottom-2 left-2 bg-success/80 text-white text-[10px] px-2 py-0.5 rounded-full font-medium">
                    {t('camera.photoSaved')}
                  </div>
                </div>
              )}

              <p className="text-xs text-muted text-center font-medium">
                {t(isInside ? 'camera.enter.inside' : 'camera.enter.outside')}
              </p>

              {/* Width */}
              <div className="bg-slate-50 rounded-md p-3 space-y-2">
                <label className="flex items-center gap-2 text-[10px] font-medium text-muted uppercase tracking-wide">
                  <ArrowLeftRight className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />
                  {t(isInside ? 'camera.width.inside' : 'camera.width.outside')}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="200"
                    value={widthWhole}
                    onChange={(e) => setWidthWhole(e.target.value)}
                    placeholder="36"
                    autoFocus
                    className="w-28 border border-border rounded-lg px-3 py-3 text-lg font-semibold text-primary focus:border-accent outline-none text-center bg-white"
                  />
                  <span className="text-sm font-medium text-muted">{t('camera.inches')}</span>
                </div>
              </div>

              {/* Height */}
              <div className="bg-slate-50 rounded-md p-3 space-y-2">
                <label className="flex items-center gap-2 text-[10px] font-medium text-muted uppercase tracking-wide">
                  <ArrowUpDown className="w-3.5 h-3.5 text-primary" strokeWidth={1.5} />
                  {t(isInside ? 'camera.height.inside' : 'camera.height.outside')}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="200"
                    value={heightWhole}
                    onChange={(e) => setHeightWhole(e.target.value)}
                    placeholder="48"
                    className="w-28 border border-border rounded-lg px-3 py-3 text-lg font-semibold text-primary focus:border-accent outline-none text-center bg-white"
                  />
                  <span className="text-sm font-medium text-muted">{t('camera.inches')}</span>
                </div>
              </div>

              <button
                disabled={!canSubmit}
                onClick={() => onComplete({ width: totalWidth, height: totalHeight, photo })}
                className={`w-full py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  canSubmit
                    ? 'bg-amber-400 text-primary hover:bg-amber-300 shadow-lg shadow-amber-400/30'
                    : 'bg-slate-100 text-slate-300 cursor-not-allowed'
                }`}
              >
                {t('camera.save')} <ChevronRight className="w-4 h-4" strokeWidth={2} />
              </button>

              {!photo && (
                <button
                  onClick={() => setStep('camera')}
                  className="w-full text-center text-xs text-muted hover:text-primary cursor-pointer py-1"
                >
                  {t('camera.addPhoto')}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Tip({ icon: Icon, text }) {
  return (
    <div className="flex items-start gap-2.5 text-xs">
      <Icon className="w-3.5 h-3.5 text-accent flex-shrink-0 mt-0.5" strokeWidth={1.5} />
      <span className="text-slate-600">{text}</span>
    </div>
  );
}
