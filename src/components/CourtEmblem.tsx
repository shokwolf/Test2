import React, {useState} from 'react';
import {useLocale} from '../utils/i18n';

interface CourtEmblemProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CourtEmblemProps['size']>, string> = {
  sm: 'w-9 h-9',
  md: 'w-14 h-14',
  lg: 'w-16 h-16',
};

export const CourtEmblem: React.FC<CourtEmblemProps> = ({size = 'md', className = ''}) => {
  const {t} = useLocale();
  const [imgFailed, setImgFailed] = useState(false);
  const dims = SIZE_CLASSES[size];

  if (imgFailed) {
    return (
      <div
        className={`${dims} shrink-0 rounded-full border border-slate-800/40 dark:border-slate-600 bg-white flex items-center justify-center shadow-sm ${className}`}
        aria-label={t('شعار المحكمة الاتحادية العليا', 'Federal Supreme Court Emblem')}
      >
        <svg viewBox="0 0 64 64" className="w-3/4 h-3/4" fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="28" stroke="#0f172a" strokeWidth="2" />
          <path d="M32 14V46M22 46H42M16 24H48" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M16 24L11 35H21L16 24ZM48 24L43 35H53L48 24Z" stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`${dims} shrink-0 rounded-full overflow-hidden border border-slate-300 dark:border-slate-700 bg-white p-0.5 shadow-sm flex items-center justify-center ${className}`}
    >
      <img
        src="/assets/aistudio/images__4__5211430e.jpeg"
        alt={t(
          'الشعار الرسمي للمحكمة الاتحادية العليا في جمهورية العراق',
          'Official Emblem of the Federal Supreme Court of the Republic of Iraq',
        )}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-full h-full object-contain"
      />
    </div>
  );
};
