import {Calendar} from 'lucide-react';
import React, {useEffect, useRef, useState} from 'react';
import {formatArabicDate, parseUserDateInputToIso} from '../utils/arabicFormats';
import {useLocale} from '../utils/i18n';

interface DateInputFieldProps {
  value: string; // Canonical ISO YYYY-MM-DD or ''
  onChange: (isoDate: string) => void;
  placeholder?: string;
  className?: string;
  required?: boolean;
  ariaLabel?: string;
}

export const DateInputField: React.FC<DateInputFieldProps> = ({
  value,
  onChange,
  placeholder,
  className = '',
  required,
  ariaLabel,
}) => {
  const {lang, numerals, isRtl, t} = useLocale();
  const pickerRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const [text, setText] = useState(() => (value ? formatArabicDate(value, lang, numerals) : ''));

  useEffect(() => {
    if (!focused) {
      setText(value ? formatArabicDate(value, lang, numerals) : '');
    }
  }, [value, lang, numerals, focused]);

  const handleTextChange = (raw: string) => {
    setText(raw);
    const trimmed = raw.trim();
    if (!trimmed) {
      onChange('');
      return;
    }
    const iso = parseUserDateInputToIso(trimmed);
    if (iso) {
      onChange(iso);
    }
  };

  const handleBlur = () => {
    setFocused(false);
    const trimmed = text.trim();
    if (!trimmed) {
      onChange('');
      setText('');
      return;
    }
    const iso = parseUserDateInputToIso(trimmed);
    if (iso) {
      onChange(iso);
      setText(formatArabicDate(iso, lang, numerals));
    } else {
      setText(value ? formatArabicDate(value, lang, numerals) : '');
    }
  };

  const openNativePicker = () => {
    const el = pickerRef.current;
    if (!el) return;
    if (typeof (el as HTMLInputElement & {showPicker?: () => void}).showPicker === 'function') {
      try {
        (el as HTMLInputElement & {showPicker: () => void}).showPicker();
        return;
      } catch {
        // Fallback below
      }
    }
    el.focus();
    el.click();
  };

  const defaultPlaceholder =
    placeholder ||
    (numerals === 'arab'
      ? t('٣٠/١٢/٢٠٢٦', '٣٠/١٢/٢٠٢٦')
      : t('30/12/2026', 'DD/MM/YYYY'));

  return (
    <div className="relative">
      <input
        type="text"
        dir="ltr"
        inputMode="numeric"
        value={text}
        onFocus={() => setFocused(true)}
        onChange={(e) => handleTextChange(e.target.value)}
        onBlur={handleBlur}
        placeholder={defaultPlaceholder}
        required={required}
        aria-label={ariaLabel}
        className={`${className} ${isRtl ? 'pl-8 pr-3 text-right' : 'pr-8 pl-3 text-left'}`}
      />
      <input
        ref={pickerRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        value={value}
        onChange={(e) => {
          const nextIso = e.target.value;
          onChange(nextIso);
          setText(nextIso ? formatArabicDate(nextIso, lang, numerals) : '');
        }}
        className="sr-only"
      />
      <button
        type="button"
        onClick={openNativePicker}
        title={t('اختيار التاريخ من التقويم', 'Pick date from calendar')}
        aria-label={t('اختيار التاريخ من التقويم', 'Pick date from calendar')}
        className={`absolute top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-blue-700 dark:hover:text-blue-300 cursor-pointer ${
          isRtl ? 'left-1.5' : 'right-1.5'
        }`}
      >
        <Calendar className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
