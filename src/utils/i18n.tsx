import React, {createContext, useContext} from 'react';
import type {
  ActionRequired,
  AppLanguage,
  AttachmentKind,
  CorrespondenceDirection,
  DeliveryMethod,
  DocumentKind,
  NumeralSystem,
  PriorityLevel,
  SecurityLevel,
  WorkflowStatus,
} from '../types/archive';
import {
  ACTION_LABELS,
  ACTION_LABELS_EN,
  ATTACHMENT_KIND_LABELS,
  ATTACHMENT_KIND_LABELS_EN,
  DELIVERY_METHOD_LABELS,
  DELIVERY_METHOD_LABELS_EN,
  DIRECTION_LABELS,
  DIRECTION_LABELS_EN,
  DOCUMENT_KIND_LABELS,
  DOCUMENT_KIND_LABELS_EN,
  formatArabicDate,
  formatBytes,
  formatDateTime,
  formatDigits,
  formatHijriDate,
  IRAQI_MARGIN_TEMPLATES,
  IRAQI_MARGIN_TEMPLATES_EN,
  PRIORITY_LABELS,
  PRIORITY_LABELS_EN,
  SECURITY_LABELS,
  SECURITY_LABELS_EN,
  STATUS_LABELS,
  STATUS_LABELS_EN,
} from './arabicFormats';

export interface LocaleContextValue {
  lang: AppLanguage;
  numerals: NumeralSystem;
  isRtl: boolean;
  setLang: (next: AppLanguage) => void;
  setNumerals: (next: NumeralSystem) => void;
  t: (ar: string, en: string) => string;
  fmtNum: (val: string | number | undefined | null) => string;
  fmtDate: (dateStr?: string) => string;
  fmtHijri: (dateStr?: string) => string;
  fmtDateTime: (isoStr: string) => string;
  fmtBytes: (bytes: number) => string;
  directionLabel: (dir: CorrespondenceDirection) => string;
  documentKindLabel: (kind: DocumentKind) => string;
  priorityLabel: (priority: PriorityLevel) => string;
  securityLabel: (sec: SecurityLevel) => string;
  statusLabel: (status: WorkflowStatus) => string;
  actionLabel: (action: ActionRequired) => string;
  deliveryLabel: (method: DeliveryMethod) => string;
  attachmentKindLabel: (kind: AttachmentKind) => string;
  marginTemplates: string[];
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

interface LocaleProviderProps {
  lang: AppLanguage;
  numerals: NumeralSystem;
  onChangeLang: (next: AppLanguage) => void;
  onChangeNumerals: (next: NumeralSystem) => void;
  children: React.ReactNode;
}

export const LocaleProvider: React.FC<LocaleProviderProps> = ({
  lang,
  numerals,
  onChangeLang,
  onChangeNumerals,
  children,
}) => {
  const isEn = lang === 'en';

  const value: LocaleContextValue = {
    lang,
    numerals,
    isRtl: lang === 'ar',
    setLang: onChangeLang,
    setNumerals: onChangeNumerals,
    t: (ar, en) => (isEn ? en : ar),
    fmtNum: (val) => formatDigits(val, numerals),
    fmtDate: (dateStr) => formatArabicDate(dateStr, lang, numerals),
    fmtHijri: (dateStr) => formatHijriDate(dateStr, lang, numerals),
    fmtDateTime: (isoStr) => formatDateTime(isoStr, lang, numerals),
    fmtBytes: (bytes) => formatBytes(bytes, lang, numerals),
    directionLabel: (dir) => (isEn ? DIRECTION_LABELS_EN[dir] : DIRECTION_LABELS[dir]),
    documentKindLabel: (kind) => (isEn ? DOCUMENT_KIND_LABELS_EN[kind] : DOCUMENT_KIND_LABELS[kind]),
    priorityLabel: (p) => (isEn ? PRIORITY_LABELS_EN[p] : PRIORITY_LABELS[p]),
    securityLabel: (s) => (isEn ? SECURITY_LABELS_EN[s] : SECURITY_LABELS[s]),
    statusLabel: (st) => (isEn ? STATUS_LABELS_EN[st] : STATUS_LABELS[st]),
    actionLabel: (a) => (isEn ? ACTION_LABELS_EN[a] : ACTION_LABELS[a]),
    deliveryLabel: (m) => (isEn ? DELIVERY_METHOD_LABELS_EN[m] : DELIVERY_METHOD_LABELS[m]),
    attachmentKindLabel: (k) => (isEn ? ATTACHMENT_KIND_LABELS_EN[k] : ATTACHMENT_KIND_LABELS[k]),
    marginTemplates: isEn ? IRAQI_MARGIN_TEMPLATES_EN : IRAQI_MARGIN_TEMPLATES,
  };

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
};

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error('useLocale must be used within LocaleProvider');
  }
  return ctx;
}
