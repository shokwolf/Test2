import {Download, MonitorDown, X} from 'lucide-react';
import React, {useState} from 'react';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';
import {useLocale} from '../utils/i18n';

export const PWAInstallButton: React.FC = () => {
  const {t, isRtl} = useLocale();
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="w-full flex items-center justify-center gap-2 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 px-3 py-2 text-xs font-medium text-blue-800 dark:text-blue-200 hover:bg-blue-100/80 dark:hover:bg-blue-900/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {isInstallable ? <Download className="w-4 h-4 shrink-0" /> : <MonitorDown className="w-4 h-4 shrink-0" />}
        <span>
          {isInstallable
            ? t('تثبيت كتطبيق ويندوز', 'Install Windows App')
            : t('تثبيت على سطح المكتب', 'Install on Desktop')}
        </span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {t('تثبيت البرنامج على ويندوز 10 و 11', 'Install App on Windows 10 & 11')}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label={t('إغلاق', 'Close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {isIOS ? (
                <p>
                  {t(
                    'اضغط على زر مشاركة (Share) في متصفح Safari ثم اختر إضافة إلى الشاشة الرئيسية.',
                    'Tap the Share button in Safari, then choose Add to Home Screen.',
                  )}
                </p>
              ) : (
                <>
                  <p>
                    {t(
                      'لإضافة البرنامج إلى قائمة ابدأ وشريط المهام وتشغيله بنافذة مستقلة على ويندوز 10 أو 11 (مع دعم ربط مجلد القرص المحلي):',
                      'To add this app to the Start Menu & Taskbar and run it in a standalone Windows 10/11 window with full local folder access:',
                    )}
                  </p>
                  <ol className="list-decimal list-inside space-y-2 text-slate-600 dark:text-slate-400">
                    <li>
                      {t(
                        'افتح رابط التطبيق في متصفح Microsoft Edge أو Google Chrome بوضع نافذة كاملة (خارج إطار المعاينة).',
                        'Open the app URL in Microsoft Edge or Google Chrome in a standalone tab.',
                      )}
                    </li>
                    <li>
                      {t(
                        'من شريط العنوان أعلى المتصفح، اضغط على أيقونة التثبيت (Install) أو من القائمة اختر التطبيقات ← تثبيت هذا الموقع كتطبيق.',
                        'Click the Install icon in the address bar, or select Apps → Install this site as an app.',
                      )}
                    </li>
                    <li>
                      {t(
                        'بعد التثبيت سيعمل البرنامج كتطبيق مكتبي مستقل حتى عند انقطاع الإنترنت.',
                        'Once installed, it launches as a standalone desktop app and works offline.',
                      )}
                    </li>
                  </ol>
                </>
              )}
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-medium hover:bg-blue-800 transition-colors cursor-pointer"
              >
                {isRtl ? 'حسناً' : 'OK'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const {t, isRtl} = useLocale();
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      className={`no-print fixed bottom-4 z-40 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950 px-3 py-2 text-xs font-medium text-amber-900 dark:text-amber-200 shadow-sm ${
        isRtl ? 'left-4' : 'right-4'
      }`}
    >
      {t(
        'وضع العمل دون إنترنت — جميع البيانات والملفات تُحفظ محلياً على جهازك',
        'Offline Mode — All records and files are stored locally on your device',
      )}
    </div>
  );
};
