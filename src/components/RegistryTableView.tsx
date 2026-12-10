import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  ClipboardCheck,
  FileImage,
  FileSpreadsheet,
  FileText,
  Filter,
  Paperclip,
  Plus,
  Printer,
  Search,
  SlidersHorizontal,
  Table,
  X,
} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import type {ArchiveFilters, CorrespondenceRecord, PriorityLevel, WorkflowStatus} from '../types/archive';
import {
  DEFAULT_CLASSIFICATIONS,
  getLocalTodayIso,
  isRecordDueSoon,
  isRecordOverdue,
  PRIORITY_LABELS,
  STATUS_LABELS,
} from '../utils/arabicFormats';
import {useLocale} from '../utils/i18n';
import {CourtEmblem} from './CourtEmblem';
import {DateInputField} from './DateInputField';

interface RegistryTableViewProps {
  records: CorrespondenceRecord[];
  allRecords: CorrespondenceRecord[];
  filters: ArchiveFilters;
  selectedRecordId: string | null;
  departmentName: string;
  onFiltersChange: (next: ArchiveFilters) => void;
  onSelectRecord: (record: CorrespondenceRecord) => void;
  onCreateNew: () => void;
  onPrintHandoffSheet: (selectedRecords: CorrespondenceRecord[]) => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
}

export const RegistryTableView: React.FC<RegistryTableViewProps> = ({
  records,
  allRecords,
  filters,
  selectedRecordId,
  departmentName,
  onFiltersChange,
  onSelectRecord,
  onCreateNew,
  onPrintHandoffSheet,
  searchInputRef,
}) => {
  const {
    t,
    isRtl,
    fmtNum,
    fmtDate,
    directionLabel,
    priorityLabel,
    securityLabel,
    statusLabel,
  } = useLocale();
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());

  const stats = useMemo(() => {
    const incoming = allRecords.filter((r) => r.direction === 'incoming').length;
    const outgoing = allRecords.filter((r) => r.direction === 'outgoing').length;
    const overdue = allRecords.filter((r) => isRecordOverdue(r.dueDate, r.status)).length;
    const pending = allRecords.filter(
      (r) => r.status === 'registered' || r.status === 'in_progress' || r.status === 'awaiting_reply',
    ).length;
    return {total: allRecords.length, incoming, outgoing, overdue, pending};
  }, [allRecords]);

  const availableYears = useMemo(() => {
    const years = new Set(
      allRecords
        .map((r) => (r.registrationDate || r.documentDate).slice(0, 4))
        .filter(Boolean),
    );
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [allRecords]);

  const availableClassifications = useMemo(() => {
    return Array.from(
      new Set([...DEFAULT_CLASSIFICATIONS, ...allRecords.map((r) => r.classification).filter(Boolean)]),
    );
  }, [allRecords]);

  const hasActiveAdvancedFilters =
    filters.classification !== 'all' ||
    filters.priority !== 'all' ||
    filters.security !== 'all' ||
    filters.fileKind !== 'all' ||
    filters.year !== 'all' ||
    Boolean(filters.dateFrom) ||
    Boolean(filters.dateTo) ||
    Boolean(filters.entityFilter);

  const resetAllFilters = () => {
    onFiltersChange({
      query: '',
      direction: 'all',
      status: 'all',
      classification: 'all',
      priority: 'all',
      security: 'all',
      fileKind: 'all',
      year: 'all',
      dateFrom: '',
      dateTo: '',
      entityFilter: '',
    });
  };

  const toggleChecked = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllVisible = () => {
    if (records.length > 0 && records.every((r) => checkedIds.has(r.id))) {
      setCheckedIds(new Set());
    } else {
      setCheckedIds(new Set(records.map((r) => r.id)));
    }
  };

  const selectedForHandoff = useMemo(
    () => records.filter((r) => checkedIds.has(r.id)),
    [records, checkedIds],
  );

  return (
    <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
      {/* Print Header */}
      <div className="hidden print-only mb-6 border-b-2 border-slate-900 pb-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <CourtEmblem size="md" />
            <div>
              <div className="text-center w-fit mb-1">
                <div className="text-base text-slate-800 font-calligraphy leading-[1.35]">
                  {t('جمهورية العراق', 'Republic of Iraq')}
                </div>
                <div className="text-xl text-slate-950 font-calligraphy leading-[1.4]">
                  {t('المحكمة الاتحادية العليا', 'Federal Supreme Court')}
                </div>
              </div>
              <h1 className="text-xl font-bold">
                {departmentName || t('ديوان الأرشفة — سجل الكتب الرسمية', 'Diwan Archive — Official Registry')}
              </h1>
              <p className="text-sm text-slate-700 mt-1">
                {t(
                  `سجل الكتب الصادرة والواردة — عدد السجلات المطابقة: ${fmtNum(records.length)}`,
                  `Incoming & Outgoing Registry — Matching records: ${fmtNum(records.length)}`,
                )}
              </p>
            </div>
          </div>
          <div className="text-xs text-slate-600 font-mono-num">
            {t('تاريخ الطباعة:', 'Print Date:')} {fmtDate(getLocalTodayIso())}
          </div>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div
        className={`no-print grid grid-cols-2 lg:grid-cols-4 border-b border-stone-200/80 dark:border-slate-800/80 bg-white/78 dark:bg-slate-900/80 backdrop-blur-md divide-x ${
          isRtl ? 'divide-x-reverse' : ''
        } divide-stone-200/80 dark:divide-slate-800/80`}
      >
        <div className="px-5 py-3.5">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {t('إجمالي الكتب المؤرشفة', 'Total Archived Letters')}
          </div>
          <div className="text-2xl font-bold font-mono-num text-slate-900 dark:text-slate-100 mt-0.5">
            {fmtNum(stats.total)}
          </div>
        </div>
        <div className="px-5 py-3.5">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {t('الكتب الواردة / الصادرة', 'Incoming / Outgoing')}
          </div>
          <div className="text-2xl font-bold font-mono-num text-slate-900 dark:text-slate-100 mt-0.5">
            {fmtNum(stats.incoming)} <span className="text-sm font-normal text-slate-400">/</span>{' '}
            {fmtNum(stats.outgoing)}
          </div>
        </div>
        <div className="px-5 py-3.5">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {t('معاملات قيد الإجراء', 'Pending / Active')}
          </div>
          <div className="text-2xl font-bold font-mono-num text-blue-800 dark:text-blue-300 mt-0.5">
            {fmtNum(stats.pending)}
          </div>
        </div>
        <div className="px-5 py-3.5">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {t('تجاوزت موعد الرد', 'Overdue Replies')}
          </div>
          <div
            className={`text-2xl font-bold font-mono-num mt-0.5 ${
              stats.overdue > 0 ? 'text-red-700 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {fmtNum(stats.overdue)}
          </div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="no-print px-5 py-3.5 border-b border-stone-200/80 dark:border-slate-800/80 bg-stone-50/78 dark:bg-slate-950/76 backdrop-blur-md space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[260px]">
            <Search
              className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                isRtl ? 'right-3' : 'left-3'
              }`}
            />
            <input
              ref={searchInputRef}
              type="text"
              value={filters.query}
              onChange={(e) => onFiltersChange({...filters, query: e.target.value})}
              placeholder={t(
                'ابحث بالعربي أو الإنجليزي، الأرقام (١٢٣ / 123)، الرموز، الموضوع، أو محتوى Excel وWord وPDF...',
                'Search AR / EN, numbers (123 / ١٢٣), symbols, subject, entity, or Excel / Word / PDF content...',
              )}
              className={`w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                isRtl ? 'pr-9 pl-8' : 'pl-9 pr-8'
              }`}
            />
            {filters.query && (
              <button
                type="button"
                onClick={() => onFiltersChange({...filters, query: ''})}
                className={`absolute top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 ${
                  isRtl ? 'left-2.5' : 'right-2.5'
                }`}
                aria-label={t('مسح البحث', 'Clear search')}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
            {(
              [
                ['all', t('الكل', 'All')],
                ['incoming', t('وارد', 'Incoming')],
                ['outgoing', t('صادر', 'Outgoing')],
                ['internal', t('داخلي', 'Internal')],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => onFiltersChange({...filters, direction: val})}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filters.direction === val
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            value={filters.status}
            onChange={(e) =>
              onFiltersChange({...filters, status: e.target.value as ArchiveFilters['status']})
            }
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="all">{t('كل الحالات', 'All Statuses')}</option>
            <option value="overdue">{t('متأخرة عن الموعد', 'Overdue')}</option>
            {(Object.keys(STATUS_LABELS) as WorkflowStatus[]).map((k) => (
              <option key={k} value={k}>
                {statusLabel(k)}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowAdvancedFilters((s) => !s)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showAdvancedFilters || hasActiveAdvancedFilters
                ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{t('فلاتر متقدمة', 'Advanced Filters')}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            title={t('طباعة السجل الظاهر', 'Print visible registry')}
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t('طباعة السجل', 'Print Registry')}</span>
          </button>
        </div>

        {/* Mail Handoff Selection Bar */}
        {selectedForHandoff.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 px-4 py-2 text-xs">
            <span className="font-semibold text-blue-900 dark:text-blue-200">
              {t(
                `تم تحديد ${fmtNum(selectedForHandoff.length)} كتاب لتسليم البريد`,
                `Selected ${fmtNum(selectedForHandoff.length)} record(s) for mail handoff`,
              )}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onPrintHandoffSheet(selectedForHandoff)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-700 text-white font-medium hover:bg-blue-800 cursor-pointer"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>{t('طباعة كشف ذمة تسليم البريد', 'Print Mail Handoff Sheet')}</span>
              </button>
              <button
                type="button"
                onClick={() => setCheckedIds(new Set())}
                className="px-2.5 py-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
              >
                {t('إلغاء التحديد', 'Clear Selection')}
              </button>
            </div>
          </div>
        )}

        {/* Entity Filter Banner */}
        {filters.entityFilter && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/30 px-3 py-1.5 text-xs text-blue-900 dark:text-blue-200">
            <span>
              {t('تصفية حسب الجهة:', 'Filtered by Entity:')} <strong>{filters.entityFilter}</strong>
            </span>
            <button
              type="button"
              onClick={() => onFiltersChange({...filters, entityFilter: ''})}
              className="text-blue-700 dark:text-blue-300 hover:underline font-medium"
            >
              {t('إلغاء التصفية', 'Clear Filter')}
            </button>
          </div>
        )}

        {/* Expandable Advanced Filters */}
        {showAdvancedFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {t('الأضبارة / التصنيف', 'Folder / Category')}
              </label>
              <select
                value={filters.classification}
                onChange={(e) => onFiltersChange({...filters, classification: e.target.value})}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
              >
                <option value="all">{t('كافة الأضابير', 'All Folders')}</option>
                {availableClassifications.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {t('نوع الملف المرفق', 'Attachment Type')}
              </label>
              <select
                value={filters.fileKind}
                onChange={(e) =>
                  onFiltersChange({...filters, fileKind: e.target.value as ArchiveFilters['fileKind']})
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
              >
                <option value="all">{t('جميع الصيغ', 'All Formats')}</option>
                <option value="pdf">{t('ملفات PDF', 'PDF Documents')}</option>
                <option value="word">{t('مستندات Word', 'Word Documents')}</option>
                <option value="excel">{t('جداول Excel', 'Excel Spreadsheets')}</option>
                <option value="powerpoint">{t('عروض PowerPoint', 'PowerPoint Decks')}</option>
                <option value="image">{t('صور ممسوحة', 'Scanned Images')}</option>
                <option value="text">{t('ملفات نصية', 'Text / Data Files')}</option>
                <option value="archive">{t('ملفات مضغوطة ZIP', 'ZIP Archives')}</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {t('الأهمية', 'Priority')}
              </label>
              <select
                value={filters.priority}
                onChange={(e) =>
                  onFiltersChange({...filters, priority: e.target.value as ArchiveFilters['priority']})
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
              >
                <option value="all">{t('الكل', 'All')}</option>
                {(Object.keys(PRIORITY_LABELS) as PriorityLevel[]).map((k) => (
                  <option key={k} value={k}>
                    {priorityLabel(k)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {t('السنة', 'Year')}
              </label>
              <select
                value={filters.year}
                onChange={(e) => onFiltersChange({...filters, year: e.target.value})}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono-num"
              >
                <option value="all">{t('كل السنوات', 'All Years')}</option>
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    {fmtNum(y)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {t('من تاريخ', 'From Date')}
              </label>
              <DateInputField
                value={filters.dateFrom}
                onChange={(nextIso) => onFiltersChange({...filters, dateFrom: nextIso})}
                ariaLabel={t('من تاريخ', 'From Date')}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 py-1.5 text-xs font-mono-num"
              />
            </div>

            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  {t('إلى تاريخ', 'To Date')}
                </label>
                <DateInputField
                  value={filters.dateTo}
                  onChange={(nextIso) => onFiltersChange({...filters, dateTo: nextIso})}
                  ariaLabel={t('إلى تاريخ', 'To Date')}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 py-1.5 text-xs font-mono-num"
                />
              </div>
              {hasActiveAdvancedFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  {t('تصفير', 'Reset')}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Data Grid Table */}
      <div
        className={`flex-1 overflow-auto print:overflow-visible print:bg-white print:backdrop-blur-none ${
          records.length === 0
            ? 'bg-transparent'
            : 'bg-white/76 dark:bg-slate-950/78 backdrop-blur-[3px]'
        }`}
      >
        {records.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-end pb-8 sm:pb-12 px-6 text-center">
            <div className="rounded-2xl border border-stone-200/90 dark:border-slate-700/85 bg-white/88 dark:bg-slate-900/88 backdrop-blur-md px-7 py-5 shadow-lg max-w-md flex flex-col items-center">
              <Filter className="w-8 h-8 text-amber-700 dark:text-amber-400 mb-2.5" />
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {allRecords.length === 0
                  ? t('لا توجد كتب مؤرشفة بعد', 'No archived correspondence yet')
                  : t('لا توجد نتائج مطابقة لخيارات البحث الحالية', 'No records match your search filters')}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md mt-1">
                {allRecords.length === 0
                  ? t(
                      'ابدأ بقيد أول كتاب صادر أو وارد وأرفق ملفات PDF أو Word أو Excel أو الصور الممسوحة.',
                      'Register your first incoming or outgoing letter and attach PDF, Word, Excel, or scanned files.',
                    )
                  : t(
                      'جرّب تعديل كلمات البحث أو إزالة بعض الفلاتر لعرض جميع السجلات.',
                      'Try adjusting your search query or resetting filters to show all records.',
                    )}
              </p>
              <div className="mt-4 flex items-center gap-3">
                {allRecords.length > 0 && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="px-4 py-2 rounded-lg border border-stone-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {t('عرض كل الكتب', 'Show All Records')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onCreateNew}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-900 hover:bg-blue-950 dark:bg-blue-700 dark:hover:bg-blue-800 text-white text-sm font-medium shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t('قيد كتاب جديد', 'New Record')}</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <table className={`w-full border-collapse ${isRtl ? 'text-right' : 'text-left'}`}>
            <thead className="sticky top-0 z-10 bg-stone-100/92 dark:bg-slate-900/92 backdrop-blur-md border-b border-stone-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <tr>
                <th className={`no-print py-3 w-8 ${isRtl ? 'pr-4 pl-2' : 'pl-4 pr-2'}`}>
                  <input
                    type="checkbox"
                    checked={records.length > 0 && records.every((r) => checkedIds.has(r.id))}
                    onChange={toggleAllVisible}
                    aria-label={t('تحديد الكل لكشف البريد', 'Select all for mail handoff')}
                    className="w-3.5 h-3.5 rounded border-slate-300"
                  />
                </th>
                <th className="py-3 px-3 whitespace-nowrap">
                  {filters.direction === 'incoming'
                    ? t('رقم وتاريخ الوارد', 'Incoming No. & Date')
                    : filters.direction === 'outgoing'
                    ? t('رقم وتاريخ الصادر', 'Outgoing No. & Date')
                    : t('رقم وتاريخ الصادر / الوارد', 'Incoming / Outgoing No. & Date')}
                </th>
                <th className="py-3 px-3 whitespace-nowrap">
                  {t('العدد والتاريخ الرسمي للكتاب', 'Official Letter No. & Date')}
                </th>
                <th className="py-3 px-3">{t('موضوع الكتاب والأضبارة', 'Subject & Folder')}</th>
                <th className="py-3 px-3">{t('الجهة المرسلة / المستلمة', 'Sender / Recipient')}</th>
                <th className="py-3 px-3 whitespace-nowrap">{t('الحالة والمتابعة', 'Status & Due')}</th>
                <th className="py-3 px-3 whitespace-nowrap">{t('المرفقات', 'Attachments')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {records.map((rec) => {
                const isSelected = rec.id === selectedRecordId;
                const overdue = isRecordOverdue(rec.dueDate, rec.status);
                const dueSoon = isRecordDueSoon(rec.dueDate, rec.status);

                return (
                  <tr
                    key={rec.id}
                    onClick={() => onSelectRecord(rec)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-blue-50/90 dark:bg-blue-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-900/70'
                    }`}
                  >
                    <td
                      className={`no-print py-3 align-top ${isRtl ? 'pr-4 pl-2' : 'pl-4 pr-2'}`}
                      onClick={(e) => toggleChecked(rec.id, e)}
                    >
                      <input
                        type="checkbox"
                        checked={checkedIds.has(rec.id)}
                        onChange={() => undefined}
                        aria-label={`${t('تحديد', 'Select')} ${rec.registryNumber}`}
                        className="w-3.5 h-3.5 mt-1 rounded border-slate-300"
                      />
                    </td>

                    <td className="py-3 px-3 align-top whitespace-nowrap">
                      <div className="flex items-center gap-1.5 font-mono-num font-semibold text-slate-900 dark:text-slate-100">
                        {rec.direction === 'incoming' ? (
                          <ArrowDownLeft className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
                        ) : rec.direction === 'outgoing' ? (
                          <ArrowUpRight className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                        ) : (
                          <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        )}
                        <span dir="auto">{fmtNum(rec.registryNumber)}</span>
                      </div>
                      <div className="text-xs font-mono-num text-slate-600 dark:text-slate-300 mt-0.5">
                        {rec.direction === 'incoming'
                          ? `${t('تاريخ الوارد:', 'Incoming Date:')} ${fmtDate(rec.registrationDate || rec.documentDate)}`
                          : rec.direction === 'outgoing'
                          ? `${t('تاريخ الصادر:', 'Outgoing Date:')} ${fmtDate(rec.registrationDate || rec.documentDate)}`
                          : `${directionLabel(rec.direction)} · ${fmtDate(rec.registrationDate || rec.documentDate)}`}
                      </div>
                    </td>

                    <td className="py-3 px-3 align-top whitespace-nowrap">
                      <div dir="auto" className="font-mono-num font-medium text-slate-900 dark:text-slate-100">
                        {fmtNum(rec.documentNumber)}
                      </div>
                      <div className="text-xs font-mono-num text-slate-600 dark:text-slate-300 mt-0.5">
                        {t('التاريخ الرسمي:', 'Official Date:')} {fmtDate(rec.documentDate)}
                      </div>
                    </td>

                    <td className="py-3 px-3 align-top min-w-[230px] max-w-md">
                      <div dir="auto" className="font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                        {rec.subject}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {rec.folderType === 'personnel' && rec.employeeName
                          ? `${t('إضبارة منتسب:', 'Personnel File:')} ${rec.employeeName}`
                          : rec.classification}
                        {rec.folderPageNumber ? ` · ${t('ص', 'p.')} ${fmtNum(rec.folderPageNumber)}` : ''}
                        {rec.priority !== 'normal' && (
                          <>
                            {' · '}
                            <span
                              className={
                                rec.priority === 'immediate'
                                  ? 'text-red-700 dark:text-red-400 font-semibold'
                                  : 'text-amber-700 dark:text-amber-400 font-semibold'
                              }
                            >
                              {priorityLabel(rec.priority)}
                            </span>
                          </>
                        )}
                        {rec.security !== 'normal' && (
                          <>
                            {' · '}
                            <span>{securityLabel(rec.security)}</span>
                          </>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-3 align-top min-w-[170px] max-w-xs">
                      <div dir="auto" className="text-slate-900 dark:text-slate-100 truncate">
                        {rec.direction === 'incoming' ? rec.senderEntity : rec.recipientEntity}
                      </div>
                      <div dir="auto" className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {rec.direction === 'incoming'
                          ? `${t('إلى:', 'To:')} ${rec.recipientEntity}`
                          : `${t('من:', 'From:')} ${rec.senderEntity}`}
                      </div>
                    </td>

                    <td className="py-3 px-3 align-top whitespace-nowrap">
                      <div
                        className={`text-xs font-semibold flex items-center gap-1 ${
                          overdue
                            ? 'text-red-700 dark:text-red-400'
                            : dueSoon
                            ? 'text-amber-700 dark:text-amber-400'
                            : rec.status === 'completed' || rec.status === 'archived'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-blue-800 dark:text-blue-300'
                        }`}
                      >
                        {overdue && <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
                        <span>{overdue ? t('متأخر عن الموعد', 'Overdue') : statusLabel(rec.status)}</span>
                      </div>
                      {rec.dueDate && (
                        <div className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400 mt-0.5">
                          {t('استحقاق:', 'Due:')} {fmtDate(rec.dueDate)}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3 align-top whitespace-nowrap">
                      {rec.attachments.length === 0 ? (
                        <span className="text-xs text-slate-400">{t('بدون مرفق', 'No files')}</span>
                      ) : (
                        <div className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                          {rec.attachments.some((a) => a.kind === 'pdf') && (
                            <FileText className="w-3.5 h-3.5 text-red-600" />
                          )}
                          {rec.attachments.some((a) => a.kind === 'word') && (
                            <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                          )}
                          {rec.attachments.some((a) => a.kind === 'excel') && (
                            <Table className="w-3.5 h-3.5 text-emerald-700" />
                          )}
                          {rec.attachments.some((a) => a.kind === 'image') && (
                            <FileImage className="w-3.5 h-3.5 text-emerald-600" />
                          )}
                          {rec.attachments.some(
                            (a) =>
                              a.kind === 'powerpoint' ||
                              a.kind === 'text' ||
                              a.kind === 'archive' ||
                              a.kind === 'other',
                          ) && <Paperclip className="w-3.5 h-3.5 text-slate-500" />}
                          <span className="font-mono-num">
                            {fmtNum(rec.attachments.length)} {t('ملف', 'file(s)')}
                          </span>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
