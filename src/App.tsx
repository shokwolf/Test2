import {
  Archive,
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Clock,
  FolderKanban,
  HardDrive,
  Menu,
  Moon,
  Plus,
  Sun,
  X,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AttachmentViewerModal} from './components/AttachmentViewerModal';
import {CourtEmblem} from './components/CourtEmblem';
import {DocumentFormModal} from './components/DocumentFormModal';
import {EntitiesDirectoryView} from './components/EntitiesDirectoryView';
import {FoldersDirectoryView} from './components/FoldersDirectoryView';
import {OfficialPrintModal, type OfficialPrintPayload} from './components/OfficialPrintModal';
import {OfflineIndicator, PWAInstallButton} from './components/PWAInstallButton';
import {RecordDetailPanel} from './components/RecordDetailPanel';
import {RegistryTableView} from './components/RegistryTableView';
import {StorageSettingsView} from './components/StorageSettingsView';
import {
  clearDemoRecords,
  deleteRecord,
  getAllRecords,
  getSettings,
  getStorageStats,
  saveRecord,
  saveSettings,
} from './services/storageVault';
import type {
  AppLanguage,
  AppSettings,
  ArchiveFilters,
  AttachmentRecord,
  CorrespondenceDirection,
  CorrespondenceRecord,
  MarginNote,
  NumeralSystem,
  StorageStats,
  WorkflowStatus,
} from './types/archive';
import {
  formatArabicDate,
  isRecordOverdue,
  matchesSearchQuery,
  STATUS_LABELS,
  toArabicIndicDigits,
} from './utils/arabicFormats';
import {LocaleProvider, useLocale} from './utils/i18n';

type ActiveSection =
  | 'all'
  | 'incoming'
  | 'outgoing'
  | 'followups'
  | 'folders'
  | 'entities'
  | 'storage';

const INITIAL_FILTERS: ArchiveFilters = {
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
};

const EMPTY_STATS: StorageStats = {
  indexedDbUsedBytes: 0,
  indexedDbQuotaBytes: 0,
  isFileSystemSupported: false,
  linkedFolderName: null,
  folderPermissionState: 'none',
  totalRecords: 0,
  totalFiles: 0,
  totalAttachmentsBytes: 0,
};

function readStoredLang(): AppLanguage {
  try {
    return localStorage.getItem('archive_lang') === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
}

function readStoredNumerals(): NumeralSystem {
  try {
    return localStorage.getItem('archive_numerals') === 'arab' ? 'arab' : 'latn';
  } catch {
    return 'latn';
  }
}

function ArchiveWorkspace() {
  const {t, lang, numerals, isRtl, setLang, setNumerals, fmtNum, fmtBytes} = useLocale();

  const [records, setRecords] = useState<CorrespondenceRecord[]>([]);
  const [stats, setStats] = useState<StorageStats>(EMPTY_STATS);
  const [settings, setSettings] = useState<AppSettings>({
    ministryName: '',
    departmentName: '',
    defaultEmployeeName: '',
    showHijriDates: true,
    language: lang,
    numeralSystem: numerals,
  });
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<ActiveSection>('all');
  const [filters, setFilters] = useState<ArchiveFilters>(INITIAL_FILTERS);
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<CorrespondenceRecord | null>(null);
  const [initialDirection, setInitialDirection] = useState<CorrespondenceDirection>('incoming');
  const [previewAttachment, setPreviewAttachment] = useState<AttachmentRecord | null>(null);
  const [printPayload, setPrintPayload] = useState<OfficialPrintPayload | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [backdropFailed, setBackdropFailed] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('archive_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const initializedLocaleRef = useRef(false);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('archive_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  const loadAll = useCallback(async () => {
    await clearDemoRecords();
    const [allRecs, currentStats, currentSettings] = await Promise.all([
      getAllRecords(),
      getStorageStats(),
      getSettings(),
    ]);
    setRecords(allRecs);
    setStats(currentStats);
    setSettings(currentSettings);
    if (!initializedLocaleRef.current) {
      initializedLocaleRef.current = true;
      if (currentSettings.language) {
        setLang(currentSettings.language);
      }
      if (currentSettings.numeralSystem) {
        setNumerals(currentSettings.numeralSystem);
      }
    }
    setLoading(false);
  }, [setLang, setNumerals]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const actionParam = params.get('action');
    const sectionParam = params.get('section') as ActiveSection | null;
    if (
      sectionParam &&
      ['all', 'incoming', 'outgoing', 'followups', 'folders', 'entities', 'storage'].includes(sectionParam)
    ) {
      handleSectionChange(sectionParam);
    }
    if (actionParam === 'new') {
      setEditingRecord(null);
      setInitialDirection(sectionParam === 'outgoing' ? 'outgoing' : 'incoming');
      setFormOpen(true);
    }
    if (actionParam || sectionParam) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (section === 'entities' || section === 'storage' || section === 'folders') {
          setSection('all');
        }
        setTimeout(() => searchInputRef.current?.focus(), 40);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [section]);

  const handleToggleLanguage = async (nextLang: AppLanguage) => {
    setLang(nextLang);
    const updated = {...settings, language: nextLang, numeralSystem: numerals};
    setSettings(updated);
    await saveSettings(updated).catch(() => undefined);
  };

  const handleToggleNumerals = async (nextNum: NumeralSystem) => {
    setNumerals(nextNum);
    const updated = {...settings, language: lang, numeralSystem: nextNum};
    setSettings(updated);
    await saveSettings(updated).catch(() => undefined);
  };

  const handleSectionChange = (next: ActiveSection) => {
    setSection(next);
    setMobileMenuOpen(false);
    if (next === 'all') {
      setFilters((f) => ({...f, direction: 'all', status: 'all'}));
    } else if (next === 'incoming') {
      setFilters((f) => ({...f, direction: 'incoming', status: 'all'}));
    } else if (next === 'outgoing') {
      setFilters((f) => ({...f, direction: 'outgoing', status: 'all'}));
    } else if (next === 'followups') {
      setFilters((f) => ({...f, direction: 'all', status: 'overdue'}));
    }
  };

  const filteredRecords = useMemo(() => {
    const hasQuery = Boolean(filters.query.trim());

    return records.filter((rec) => {
      if (filters.direction !== 'all' && rec.direction !== filters.direction) return false;

      if (filters.status === 'overdue') {
        const needsFollowup =
          isRecordOverdue(rec.dueDate, rec.status) ||
          rec.status === 'awaiting_reply' ||
          rec.status === 'in_progress';
        if (!needsFollowup) return false;
      } else if (filters.status !== 'all' && rec.status !== filters.status) {
        return false;
      }

      if (filters.classification !== 'all' && rec.classification !== filters.classification) {
        return false;
      }
      if (filters.priority !== 'all' && rec.priority !== filters.priority) return false;
      if (filters.security !== 'all' && rec.security !== filters.security) return false;
      const effectiveDate = rec.registrationDate || rec.documentDate;
      if (filters.year !== 'all' && !(effectiveDate || '').startsWith(filters.year)) {
        return false;
      }
      if (filters.dateFrom && effectiveDate < filters.dateFrom) return false;
      if (filters.dateTo && effectiveDate > filters.dateTo) return false;

      if (filters.fileKind !== 'all') {
        const hasKind = rec.attachments.some((a) => a.kind === filters.fileKind);
        if (!hasKind) return false;
      }

      if (filters.entityFilter) {
        const ef = filters.entityFilter.trim().toLowerCase();
        if (
          rec.senderEntity.toLowerCase() !== ef &&
          rec.recipientEntity.toLowerCase() !== ef
        ) {
          return false;
        }
      }

      if (hasQuery) {
        const searchFields = [
          rec.registryNumber,
          toArabicIndicDigits(rec.registryNumber),
          rec.documentNumber,
          toArabicIndicDigits(rec.documentNumber),
          rec.documentDate,
          rec.registrationDate,
          formatArabicDate(rec.documentDate, 'ar', 'latn'),
          formatArabicDate(rec.registrationDate, 'ar', 'latn'),
          rec.dueDate ? formatArabicDate(rec.dueDate, 'ar', 'latn') : '',
          rec.subject,
          rec.summary,
          rec.senderEntity,
          rec.recipientEntity,
          rec.signatoryName,
          rec.registeredBy,
          rec.classification,
          rec.employeeName || '',
          rec.employeeCode || '',
          rec.folderPageNumber || '',
          rec.physicalLocation || '',
          ...(rec.margins?.map((m) => `${m.author} ${m.targetDepartment} ${m.text}`) || []),
          ...rec.keywords,
          ...rec.attachments.map((a) => `${a.name} ${a.extractedText || ''}`),
        ];

        if (!matchesSearchQuery(searchFields, filters.query)) return false;
      }

      return true;
    });
  }, [records, filters]);

  const selectedRecord = useMemo(
    () => records.find((r) => r.id === selectedRecordId) || null,
    [records, selectedRecordId],
  );

  const overdueCount = useMemo(
    () => records.filter((r) => isRecordOverdue(r.dueDate, r.status)).length,
    [records],
  );

  const handleOpenCreate = () => {
    setEditingRecord(null);
    setInitialDirection(section === 'outgoing' ? 'outgoing' : 'incoming');
    setFormOpen(true);
  };

  const handleSaveRecord = async (record: CorrespondenceRecord) => {
    await saveRecord(record);
    await loadAll();
    setSelectedRecordId(record.id);
  };

  const handleDeleteRecord = async (recordId: string) => {
    await deleteRecord(recordId);
    if (selectedRecordId === recordId) setSelectedRecordId(null);
    await loadAll();
  };

  const handleQuickUpdateStatus = async (
    record: CorrespondenceRecord,
    nextStatus: WorkflowStatus,
    note: string,
  ) => {
    const now = new Date().toISOString();
    const updated: CorrespondenceRecord = {
      ...record,
      status: nextStatus,
      updatedAt: now,
      auditLog: [
        {
          id: `aud_${Date.now()}`,
          timestamp: now,
          action: t(
            `تغيير الحالة إلى: ${STATUS_LABELS[nextStatus]}`,
            `Status changed to: ${nextStatus}`,
          ),
          actor: settings.defaultEmployeeName || t('موظف الأرشفة', 'Archivist'),
          notes: note || undefined,
        },
        ...record.auditLog,
      ],
    };
    await saveRecord(updated);
    await loadAll();
  };

  const handleAddMargin = async (
    record: CorrespondenceRecord,
    margin: Omit<MarginNote, 'id'>,
  ) => {
    const now = new Date().toISOString();
    const nextMargin: MarginNote = {
      id: `m_${Date.now()}`,
      ...margin,
    };
    const updated: CorrespondenceRecord = {
      ...record,
      margins: [nextMargin, ...(record.margins || [])],
      updatedAt: now,
      auditLog: [
        {
          id: `aud_${Date.now()}`,
          timestamp: now,
          action: t(
            `إضافة هامش من ${margin.author} إلى ${margin.targetDepartment}`,
            `Added margin note from ${margin.author} to ${margin.targetDepartment}`,
          ),
          actor: settings.defaultEmployeeName || t('موظف الأرشفة', 'Archivist'),
          notes: margin.text,
        },
        ...record.auditLog,
      ],
    };
    await saveRecord(updated);
    await loadAll();
  };

  const handleFilterByEntity = (entityName: string) => {
    setSection('all');
    setFilters({...INITIAL_FILTERS, entityFilter: entityName});
  };

  const navItems: Array<{
    id: ActiveSection;
    label: string;
    icon: typeof Archive;
    count?: number;
  }> = [
    {id: 'all', label: t('سجل الكتب العام', 'Master Registry'), icon: Archive, count: records.length},
    {
      id: 'incoming',
      label: t('الكتب الواردة', 'Incoming Letters'),
      icon: ArrowDownLeft,
      count: records.filter((r) => r.direction === 'incoming').length,
    },
    {
      id: 'outgoing',
      label: t('الكتب الصادرة', 'Outgoing Letters'),
      icon: ArrowUpRight,
      count: records.filter((r) => r.direction === 'outgoing').length,
    },
    {
      id: 'followups',
      label: t('المتابعة والمواعيد', 'Follow-ups & SLA'),
      icon: Clock,
      count: overdueCount > 0 ? overdueCount : undefined,
    },
    {id: 'folders', label: t('الأضابير والمنتسبين', 'Folders & Personnel'), icon: FolderKanban},
    {id: 'entities', label: t('دليل المؤسسات', 'Entities Directory'), icon: Building2},
    {id: 'storage', label: t('الخزن والنسخ الاحتياطي', 'Storage & Settings'), icon: HardDrive},
  ];

  const sectionTitleMap: Record<ActiveSection, string> = {
    all: t('سجل الصادرة والواردة العام', 'Incoming & Outgoing Master Registry'),
    incoming: t('أرشيف الكتب الواردة', 'Incoming Correspondence Archive'),
    outgoing: t('أرشيف الكتب الصادرة', 'Outgoing Correspondence Archive'),
    followups: t('متابعة المعاملات والمواعيد', 'Action Follow-ups & Due Dates'),
    folders: t('نظام الأضابير وأضابير المنتسبين', 'Subject Folders & Personnel Files'),
    entities: t('دليل المؤسسات والوزارات', 'Ministries & Institutions Directory'),
    storage: t('إدارة الخزن المفتوح والنسخ الاحتياطي', 'Open Disk Storage, Backups & Settings'),
  };

  return (
    <div className="relative h-screen w-screen flex overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 print:h-auto print:w-auto print:overflow-visible print:block print:bg-white">
      {/* Federal Supreme Court Architectural Backdrop */}
      <div className="no-print pointer-events-none select-none fixed inset-0 z-0 overflow-hidden bg-stone-200 dark:bg-slate-950">
        {!backdropFailed && (
          <img
            src="/assets/aistudio/1796913869048_2efd6f4d.jpg"
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setBackdropFailed(true)}
            className="w-full h-full object-cover object-[center_45%] opacity-100 dark:opacity-75"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-stone-950/10 via-transparent to-stone-950/25 dark:from-slate-950/55 dark:via-slate-950/38 dark:to-slate-950/65" />
      </div>

      {/* Desktop Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 z-40 w-72 border-stone-200/85 dark:border-slate-800/85 bg-stone-50/86 dark:bg-slate-900/86 backdrop-blur-md flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          isRtl
            ? `right-0 border-l ${mobileMenuOpen ? 'translate-x-0' : 'translate-x-full'}`
            : `left-0 border-r ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`
        }`}
      >
        <div className="px-4 py-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <CourtEmblem size="md" />
            <div className="min-w-0 py-0.5 text-center flex-1">
              <div
                className={
                  lang === 'ar'
                    ? 'block text-[17px] text-slate-800 dark:text-slate-200 font-calligraphy leading-[1.35]'
                    : 'block text-[11px] font-semibold text-amber-800 dark:text-amber-400 truncate'
                }
              >
                {t('جمهورية العراق', 'Republic of Iraq')}
              </div>
              <div
                className={
                  lang === 'ar'
                    ? 'block text-[20px] text-slate-950 dark:text-white font-calligraphy leading-[1.4] mt-0.5'
                    : 'block text-sm font-bold tracking-tight text-blue-950 dark:text-blue-200 font-display leading-snug truncate'
                }
              >
                {t('المحكمة الاتحادية العليا', 'Federal Supreme Court')}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-1">
                {t('ديوان الأرشفة — الصادر والوارد', 'Correspondence Archive')}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            aria-label={t('إغلاق القائمة', 'Close Menu')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4">
          <button
            type="button"
            onClick={handleOpenCreate}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-blue-900 hover:bg-blue-950 dark:bg-blue-700 dark:hover:bg-blue-800 text-white px-4 py-2.5 text-sm font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{t('قيد كتاب جديد', 'New Record')}</span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSectionChange(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-amber-50/90 dark:bg-blue-950/60 text-blue-950 dark:text-blue-200 border border-amber-300/70 dark:border-blue-800/70 shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800/70'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`text-xs font-mono-num ${
                      item.id === 'followups' && overdueCount > 0
                        ? 'text-red-700 dark:text-red-400 font-bold'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {fmtNum(item.count)}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
          <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
            <div className="flex items-center justify-between">
              <span>{t('حجم الملفات:', 'Total Size:')}</span>
              <span className="font-mono-num font-semibold text-slate-800 dark:text-slate-200">
                {fmtBytes(stats.totalAttachmentsBytes)}
              </span>
            </div>
            <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {stats.linkedFolderName
                ? `${t('مجلد القرص:', 'Disk Folder:')} ${stats.linkedFolderName}`
                : t('خزن محلي داخلي (مفتوح)', 'Local Internal Vault (Open)')}
            </div>
          </div>
          <PWAInstallButton />
          <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
            <span>{t('الاعداد والتطوير:', 'Prepared & Developed by:')} </span>
            <span className="font-semibold text-slate-900 dark:text-slate-200">
              {t('مهند علي هاشم', 'Muhannad Ali Hashim')}
            </span>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Main Content Area */}
      <div
        className={`relative z-10 flex-1 min-w-0 flex flex-col h-full overflow-hidden print:h-auto print:overflow-visible ${
          printPayload ? 'no-print' : ''
        }`}
      >
        <header className="no-print flex items-center justify-between gap-4 px-5 py-3 border-b border-stone-200/80 dark:border-slate-800/80 bg-stone-50/84 dark:bg-slate-900/84 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label={t('فتح القائمة', 'Open Menu')}
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden shrink-0">
              <CourtEmblem size="sm" />
            </div>
            <div className="min-w-0">
              <div className="lg:hidden mb-0.5">
                <div
                  className={
                    lang === 'ar'
                      ? 'text-[14px] text-slate-800 dark:text-slate-200 font-calligraphy leading-[1.3]'
                      : 'text-[10px] font-semibold text-amber-800 dark:text-amber-400 truncate'
                  }
                >
                  {t('جمهورية العراق', 'Republic of Iraq')}
                </div>
                <div
                  className={
                    lang === 'ar'
                      ? 'text-[16px] text-slate-950 dark:text-white font-calligraphy leading-[1.35]'
                      : 'text-[12px] font-bold text-blue-900 dark:text-blue-300 truncate'
                  }
                >
                  {t('المحكمة الاتحادية العليا', 'Federal Supreme Court')}
                </div>
              </div>
              <h1 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                {sectionTitleMap[section]}
              </h1>
            </div>
          </div>

          <div className="hidden xl:flex items-center gap-5 text-xs font-medium text-slate-600 dark:text-slate-400 shrink-0">
            <button
              type="button"
              onClick={() => handleSectionChange('all')}
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('السجل العام', 'Registry')}
            </button>
            <button
              type="button"
              onClick={() => handleSectionChange('folders')}
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('الأضابير', 'Folders')}
            </button>
            <button
              type="button"
              onClick={() => handleSectionChange('entities')}
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('الجهات', 'Entities')}
            </button>
            <button
              type="button"
              onClick={() => handleSectionChange('storage')}
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('التخزين المفتوح', 'Open Storage')}
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Numeral System Toggle (Arabic-Indic vs English Digits) */}
            <div
              className="flex items-center gap-0.5 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px]"
              title={t('تبديل صيغة الأرقام المعروضة', 'Switch Display Numerals')}
            >
              <button
                type="button"
                onClick={() => void handleToggleNumerals('arab')}
                className={`px-2 py-1 rounded font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  numerals === 'arab'
                    ? 'bg-white dark:bg-slate-900 text-blue-800 dark:text-blue-300 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                ١٢٣
              </button>
              <button
                type="button"
                onClick={() => void handleToggleNumerals('latn')}
                className={`px-2 py-1 rounded font-mono-num font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  numerals === 'latn'
                    ? 'bg-white dark:bg-slate-900 text-blue-800 dark:text-blue-300 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                123
              </button>
            </div>

            {/* Language Switcher (AR / EN) */}
            <div
              className="flex items-center gap-0.5 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px]"
              title={t('تبديل لغة التطبيق', 'Switch Interface Language')}
            >
              <button
                type="button"
                onClick={() => void handleToggleLanguage('ar')}
                className={`px-2 py-1 rounded font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'ar'
                    ? 'bg-white dark:bg-slate-900 text-blue-800 dark:text-blue-300 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                عربي
              </button>
              <button
                type="button"
                onClick={() => void handleToggleLanguage('en')}
                className={`px-2 py-1 rounded font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'en'
                    ? 'bg-white dark:bg-slate-900 text-blue-800 dark:text-blue-300 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title={
                darkMode
                  ? t('التبديل للوضع النهاري', 'Switch to Light Mode')
                  : t('التبديل للوضع الليلي', 'Switch to Dark Mode')
              }
              aria-label={t('تبديل المظهر', 'Toggle theme')}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-900 hover:bg-blue-950 dark:bg-blue-700 dark:hover:bg-blue-800 text-white text-xs font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('أرشفة كتاب', 'Archive Letter')}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 min-h-0 flex overflow-hidden print:overflow-visible print:block">
          {loading ? (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
              {t('جارٍ تحميل قاعدة بيانات الأرشيف...', 'Loading archive database...')}
            </div>
          ) : section === 'folders' ? (
            <FoldersDirectoryView
              records={records}
              onFilterByClassification={(classification) => {
                setSection('all');
                setFilters({...INITIAL_FILTERS, classification});
              }}
              onFilterByEmployee={(employeeQuery) => {
                setSection('all');
                setFilters({...INITIAL_FILTERS, query: employeeQuery});
              }}
            />
          ) : section === 'entities' ? (
            <EntitiesDirectoryView
              records={records}
              onFilterByEntity={handleFilterByEntity}
            />
          ) : section === 'storage' ? (
            <StorageSettingsView
              stats={stats}
              settings={settings}
              records={records}
              onRefreshData={loadAll}
              onSaveSettings={async (next) => {
                await saveSettings(next);
                setSettings(next);
                if (next.language) setLang(next.language);
                if (next.numeralSystem) setNumerals(next.numeralSystem);
              }}
            />
          ) : (
            <>
              <RegistryTableView
                records={filteredRecords}
                allRecords={records}
                filters={filters}
                selectedRecordId={selectedRecordId}
                departmentName={settings.departmentName}
                onFiltersChange={setFilters}
                onSelectRecord={(rec) => setSelectedRecordId(rec.id)}
                onCreateNew={handleOpenCreate}
                onPrintHandoffSheet={(selected) =>
                  setPrintPayload({mode: 'handoff_sheet', records: selected})
                }
                searchInputRef={searchInputRef}
              />
              <RecordDetailPanel
                record={selectedRecord}
                allRecords={records}
                showHijriDates={settings.showHijriDates}
                defaultEmployeeName={settings.defaultEmployeeName}
                onClose={() => setSelectedRecordId(null)}
                onEdit={(rec) => {
                  setEditingRecord(rec);
                  setFormOpen(true);
                }}
                onDelete={handleDeleteRecord}
                onSelectRecord={(rec) => setSelectedRecordId(rec.id)}
                onQuickUpdateStatus={handleQuickUpdateStatus}
                onAddMargin={handleAddMargin}
                onPreviewAttachment={(att) => setPreviewAttachment(att)}
                onPrintRoutingCard={(rec) => setPrintPayload({mode: 'routing_card', record: rec})}
              />
            </>
          )}
        </main>
      </div>

      <DocumentFormModal
        isOpen={formOpen}
        editingRecord={editingRecord}
        existingRecords={records}
        defaultEmployeeName={settings.defaultEmployeeName}
        showHijriDates={settings.showHijriDates}
        initialDirection={initialDirection}
        onClose={() => setFormOpen(false)}
        onSave={handleSaveRecord}
      />

      <AttachmentViewerModal
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
      />

      <OfficialPrintModal
        payload={printPayload}
        settings={settings}
        onClose={() => setPrintPayload(null)}
      />

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  const [lang, setLang] = useState<AppLanguage>(readStoredLang);
  const [numerals, setNumerals] = useState<NumeralSystem>(readStoredNumerals);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title =
      lang === 'en'
        ? 'Federal Supreme Court of Iraq — Correspondence Archive'
        : 'المحكمة الاتحادية العليا — نظام أرشفة الكتب الصادرة والواردة';
    try {
      localStorage.setItem('archive_lang', lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem('archive_numerals', numerals);
    } catch {
      // ignore
    }
  }, [numerals]);

  return (
    <LocaleProvider
      lang={lang}
      numerals={numerals}
      onChangeLang={setLang}
      onChangeNumerals={setNumerals}
    >
      <ArchiveWorkspace />
    </LocaleProvider>
  );
}
