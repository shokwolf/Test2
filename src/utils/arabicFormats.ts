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

export const DIRECTION_LABELS: Record<CorrespondenceDirection, string> = {
  incoming: 'وارد',
  outgoing: 'صادر',
  internal: 'مذكرة داخلية',
};

export const DIRECTION_LABELS_EN: Record<CorrespondenceDirection, string> = {
  incoming: 'Incoming',
  outgoing: 'Outgoing',
  internal: 'Internal Memo',
};

export const DOCUMENT_KIND_LABELS: Record<DocumentKind, string> = {
  official_letter: 'كتاب رسمي',
  admin_order: 'أمر إداري',
  ministerial_order: 'أمر وزاري',
  diwan_order: 'أمر ديواني',
  circular: 'تعميم / إعمام',
  memo: 'مذكرة داخلية / مطالعة',
  minutes: 'محضر لجنة / اجتماع',
  contract: 'عقد / مقاولة',
  petition: 'طلب / عريضة مواطن',
  thanks_letter: 'كتاب شكر وتقدير',
  leave_notice: 'إجازة / مباشرة / انفكاك',
  decree: 'قرار إداري',
};

export const DOCUMENT_KIND_LABELS_EN: Record<DocumentKind, string> = {
  official_letter: 'Official Letter',
  admin_order: 'Administrative Order',
  ministerial_order: 'Ministerial Order',
  diwan_order: 'Diwan Order',
  circular: 'Circular',
  memo: 'Internal Memo',
  minutes: 'Meeting / Committee Minutes',
  contract: 'Contract / Agreement',
  petition: 'Petition / Citizen Request',
  thanks_letter: 'Letter of Appreciation',
  leave_notice: 'Leave / Commencement Notice',
  decree: 'Administrative Decree',
};

export const PRIORITY_LABELS: Record<PriorityLevel, string> = {
  normal: 'اعتيادي',
  urgent: 'مستعجل',
  immediate: 'فوري / هام جداً',
};

export const PRIORITY_LABELS_EN: Record<PriorityLevel, string> = {
  normal: 'Normal',
  urgent: 'Urgent',
  immediate: 'Immediate / Top Priority',
};

export const SECURITY_LABELS: Record<SecurityLevel, string> = {
  normal: 'عادي',
  restricted: 'محدود التداول',
  secret: 'سري',
  top_secret: 'سري للغاية',
  personal_secret: 'سري وشخصي',
};

export const SECURITY_LABELS_EN: Record<SecurityLevel, string> = {
  normal: 'Standard',
  restricted: 'Restricted',
  secret: 'Confidential',
  top_secret: 'Top Secret',
  personal_secret: 'Personal & Confidential',
};

export const STATUS_LABELS: Record<WorkflowStatus, string> = {
  registered: 'مسجل في الوارد/الصادر',
  in_progress: 'قيد الإجراء والمتابعة',
  awaiting_reply: 'بانتظار الإجابة',
  completed: 'منجز / نُفّذ',
  archived: 'محفوظ في الأضبارة',
};

export const STATUS_LABELS_EN: Record<WorkflowStatus, string> = {
  registered: 'Registered',
  in_progress: 'In Progress',
  awaiting_reply: 'Awaiting Reply',
  completed: 'Completed',
  archived: 'Archived in Folder',
};

export const ACTION_LABELS: Record<ActionRequired, string> = {
  for_info: 'للعلم والاطلاع',
  for_action: 'لإجراء اللازم حسب الضوابط',
  for_reply: 'للإجابة والرد',
  for_approval: 'للتوقيع والاعتماد',
  for_archive: 'للحفظ في الأضبارة',
};

export const ACTION_LABELS_EN: Record<ActionRequired, string> = {
  for_info: 'For Information',
  for_action: 'For Necessary Action',
  for_reply: 'For Reply / Response',
  for_approval: 'For Signature & Approval',
  for_archive: 'For Archiving',
};

export const DELIVERY_METHOD_LABELS: Record<DeliveryMethod, string> = {
  courier: 'معتمد الدائرة / البريد الداخلي',
  hand: 'باليد مباشرة',
  official_mail: 'البريد الرسمي',
  electronic: 'المنظومة الإلكترونية الموحدة',
  email: 'البريد الإلكتروني الرسمي',
};

export const DELIVERY_METHOD_LABELS_EN: Record<DeliveryMethod, string> = {
  courier: 'Department Courier',
  hand: 'Hand Delivered',
  official_mail: 'Official Post',
  electronic: 'Electronic System',
  email: 'Official Email',
};

export const IRAQI_MARGIN_TEMPLATES: string[] = [
  'للاطلاع وإجراء اللازم وفق الضوابط والتعليمات النافذة.',
  'إلى القسم القانوني للمطالعة وإبداء الرأي خلال (3) أيام عمل.',
  'إلى قسم الحسابات والتدقيق لتأييد الصرف والتخصيص المالي.',
  'إلى شعبة الذاتية / الموارد البشرية للتنفيذ والتأشير في الأضبارة الشخصية.',
  'تُشكل لجنة مختصة للنظر بالموضوع ورفع التوصيات إلينا.',
  'يُعمم على كافة الأقسام والشعب للعمل بموجبه.',
  'للعلم والاطلاع... يُحفظ في الأضبارة المختصة.',
  'تُعد الإجابة اللازمة ويعرض علينا للتوقيع.',
];

export const IRAQI_MARGIN_TEMPLATES_EN: string[] = [
  'For review and necessary action per applicable regulations.',
  'Refer to Legal Department for review within (3) working days.',
  'Refer to Finance & Audit for budget verification and disbursement.',
  'Refer to HR Department for execution and personal file recording.',
  'Form a specialized committee to review and submit recommendations.',
  'Circulate to all departments and divisions for compliance.',
  'For information only — file in the designated folder.',
  'Prepare the formal response and submit for signature.',
];

export const DEFAULT_CLASSIFICATIONS = [
  'الأوامر الإدارية والوزارية',
  'الشؤون الإدارية والذاتية',
  'الشؤون المالية والحسابات',
  'الموارد البشرية والتعيينات',
  'الشؤون القانونية والعقود',
  'المشتريات والمخازن',
  'الشؤون الهندسية والمشاريع',
  'الرقابة والتدقيق الداخلي',
  'شؤون المواطنين والشكاوى',
  'التخطيط والمتابعة والإحصاء',
  'تكنولوجيا المعلومات والأرشفة',
  'أضابير المنتسبين الشخصية',
];

export const ATTACHMENT_KIND_LABELS: Record<AttachmentKind, string> = {
  pdf: 'PDF',
  word: 'Word',
  excel: 'Excel / جدول',
  powerpoint: 'PowerPoint',
  image: 'صورة / مسح ضوئي',
  text: 'ملف نصي / بيانات',
  archive: 'أرشيف مضغوط (ZIP)',
  other: 'ملف مرفق',
};

export const ATTACHMENT_KIND_LABELS_EN: Record<AttachmentKind, string> = {
  pdf: 'PDF',
  word: 'Word',
  excel: 'Excel / Spreadsheet',
  powerpoint: 'PowerPoint',
  image: 'Image / Scan',
  text: 'Text / Data File',
  archive: 'Compressed Archive (ZIP)',
  other: 'Attachment',
};

const ARABIC_INDIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toEnglishDigits(input: string | number): string {
  return String(input)
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

export function toArabicIndicDigits(input: string | number): string {
  return toEnglishDigits(input).replace(/[0-9]/g, (d) => ARABIC_INDIC_DIGITS[Number(d)]);
}

export function formatDigits(
  input: string | number | undefined | null,
  numerals: NumeralSystem = 'latn',
): string {
  if (input === undefined || input === null) return '';
  return numerals === 'arab' ? toArabicIndicDigits(input) : toEnglishDigits(input);
}

/**
 * Normalizes Arabic, English, Arabic-Indic/Persian numerals, and Unicode punctuation
 * while preserving ASCII & special symbols for accurate bilingual search.
 */
export function normalizeSearchText(text: string): string {
  if (!text) return '';
  return toEnglishDigits(text.normalize('NFKC'))
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // Strip Arabic diacritics & tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/،/g, ',')
    .replace(/؛/g, ';')
    .replace(/؟/g, '?')
    .replace(/[“”«»]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—−]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripSeparators(text: string): string {
  return text.replace(/[\s\-_/\\.,،؛:|()[\]{}]+/g, '');
}

export function matchesSearchQuery(haystackParts: Array<string | undefined | null>, rawQuery: string): boolean {
  const normQuery = normalizeSearchText(rawQuery);
  if (!normQuery) return true;

  const combined = normalizeSearchText(haystackParts.filter(Boolean).join(' '));
  if (!combined) return false;

  const terms = normQuery.split(' ').filter(Boolean);
  let collapsedCombined: string | null = null;

  return terms.every((term) => {
    if (combined.includes(term)) return true;

    // Fallback when user omits/varies common path/reference separators (e.g. "104 7" vs "104/7" or "EMP10492" vs "EMP-10492")
    const collapsedTerm = stripSeparators(term);
    if (collapsedTerm.length >= 2) {
      if (collapsedCombined === null) {
        collapsedCombined = stripSeparators(combined);
      }
      return collapsedCombined.includes(collapsedTerm);
    }
    return false;
  });
}

export function formatBytes(
  bytes: number,
  lang: AppLanguage = 'ar',
  numerals: NumeralSystem = 'latn',
): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return formatDigits(lang === 'ar' ? '0 بايت' : '0 B', numerals);
  }
  const units =
    lang === 'ar' ? ['بايت', 'ك.ب', 'م.ب', 'ج.ب', 'ت.ب'] : ['B', 'KB', 'MB', 'GB', 'TB'];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, idx);
  const formatted = `${value >= 10 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
  return formatDigits(formatted, numerals);
}

export function getLocalTodayIso(): string {
  const d = new Date();
  const yyyy = String(d.getFullYear()).padStart(4, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function parseIsoDateParts(dateStr?: string): {year: number; month: number; day: number} | null {
  if (!dateStr) return null;
  const normalized = toEnglishDigits(dateStr).trim();

  // Match YYYY-MM-DD (or ISO timestamp starting with YYYY-MM-DD)
  const isoMatch = normalized.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|T|\s)/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    return isValidCalendarDate(year, month, day) ? {year, month, day} : null;
  }

  // Match DD/MM/YYYY or D/M/YYYY (with / or - or .)
  const dmyMatch = normalized.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    return isValidCalendarDate(year, month, day) ? {year, month, day} : null;
  }

  if (normalized.includes('T')) {
    const parsed = new Date(normalized);
    if (!Number.isNaN(parsed.getTime())) {
      return {
        year: parsed.getFullYear(),
        month: parsed.getMonth() + 1,
        day: parsed.getDate(),
      };
    }
  }
  return null;
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const d = new Date(year, month - 1, day);
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day;
}

export function parseUserDateInputToIso(input: string): string | null {
  const parts = parseIsoDateParts(input);
  if (!parts) return null;
  const yyyy = String(parts.year).padStart(4, '0');
  const mm = String(parts.month).padStart(2, '0');
  const dd = String(parts.day).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatArabicDate(
  dateStr?: string,
  _lang: AppLanguage = 'ar',
  numerals: NumeralSystem = 'latn',
): string {
  if (!dateStr) return '—';
  const parts = parseIsoDateParts(dateStr);
  if (!parts) return formatDigits(dateStr, numerals);
  const dd = String(parts.day).padStart(2, '0');
  const mm = String(parts.month).padStart(2, '0');
  const yyyy = String(parts.year).padStart(4, '0');
  return formatDigits(`${dd}/${mm}/${yyyy}`, numerals);
}

export function formatHijriDate(
  dateStr?: string,
  lang: AppLanguage = 'ar',
  numerals: NumeralSystem = 'latn',
): string {
  if (!dateStr) return '';
  const parts = parseIsoDateParts(dateStr);
  const parsed = parts ? new Date(parts.year, parts.month - 1, parts.day) : new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return '';
  const base = lang === 'en' ? 'en-US' : 'ar-SA';
  try {
    return new Intl.DateTimeFormat(`${base}-u-ca-islamic-umalqura-nu-${numerals}`, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(parsed);
  } catch {
    return '';
  }
}

export function formatDateTime(
  isoStr: string,
  _lang: AppLanguage = 'ar',
  numerals: NumeralSystem = 'latn',
): string {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return formatDigits(isoStr, numerals);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = String(d.getFullYear()).padStart(4, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return formatDigits(`${dd}/${mm}/${yyyy} ${hh}:${min}`, numerals);
}

export function detectAttachmentKind(filename: string, mimeType: string): {
  kind: AttachmentKind;
  extension: string;
} {
  const ext = filename.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'pdf' || mimeType === 'application/pdf') {
    return {kind: 'pdf', extension: ext || 'pdf'};
  }
  if (
    ['doc', 'docx', 'rtf', 'odt'].includes(ext) ||
    mimeType.includes('wordprocessingml') ||
    mimeType === 'application/msword' ||
    mimeType === 'application/rtf' ||
    mimeType === 'application/vnd.oasis.opendocument.text'
  ) {
    return {kind: 'word', extension: ext || 'docx'};
  }
  if (
    ['xlsx', 'xls', 'xlsm', 'xlsb', 'csv', 'ods'].includes(ext) ||
    mimeType.includes('spreadsheetml') ||
    mimeType === 'application/vnd.ms-excel' ||
    mimeType === 'text/csv' ||
    mimeType === 'application/vnd.oasis.opendocument.spreadsheet'
  ) {
    return {kind: 'excel', extension: ext || 'xlsx'};
  }
  if (
    ['ppt', 'pptx', 'odp'].includes(ext) ||
    mimeType.includes('presentationml') ||
    mimeType === 'application/vnd.ms-powerpoint'
  ) {
    return {kind: 'powerpoint', extension: ext || 'pptx'};
  }
  if (
    ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'tif', 'tiff', 'svg'].includes(ext) ||
    mimeType.startsWith('image/')
  ) {
    return {kind: 'image', extension: ext || 'png'};
  }
  if (
    ['txt', 'log', 'json', 'xml', 'html', 'htm', 'md', 'eml', 'ini', 'sql'].includes(ext) ||
    mimeType.startsWith('text/') ||
    mimeType === 'application/json' ||
    mimeType === 'application/xml'
  ) {
    return {kind: 'text', extension: ext || 'txt'};
  }
  if (['zip', 'jar'].includes(ext) || mimeType === 'application/zip') {
    return {kind: 'archive', extension: ext || 'zip'};
  }
  return {kind: 'other', extension: ext || 'bin'};
}

export function isRecordOverdue(dueDate?: string, status?: WorkflowStatus): boolean {
  if (!dueDate || status === 'completed' || status === 'archived') return false;
  const parts = parseIsoDateParts(dueDate);
  if (!parts) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(parts.year, parts.month - 1, parts.day);
  return due.getTime() < today.getTime();
}

export function isRecordDueSoon(dueDate?: string, status?: WorkflowStatus): boolean {
  if (!dueDate || status === 'completed' || status === 'archived') return false;
  const parts = parseIsoDateParts(dueDate);
  if (!parts) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(parts.year, parts.month - 1, parts.day);
  const diffDays = (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= 3;
}
