import {
  CheckCircle2,
  Database,
  Download,
  FolderOpen,
  HardDrive,
  RefreshCw,
  Upload,
} from 'lucide-react';
import React, {useEffect, useRef, useState} from 'react';
import {
  checkFolderPermission,
  exportArchiveJsonBundle,
  getSavedFolderHandle,
  importArchiveJsonBundle,
  linkLocalWindowsFolder,
  unlinkLocalWindowsFolder,
} from '../services/storageVault';
import type {AppSettings, CorrespondenceRecord, StorageStats} from '../types/archive';
import {getLocalTodayIso} from '../utils/arabicFormats';
import {useLocale} from '../utils/i18n';

interface StorageSettingsViewProps {
  stats: StorageStats;
  settings: AppSettings;
  records: CorrespondenceRecord[];
  onRefreshData: () => Promise<void>;
  onSaveSettings: (next: AppSettings) => Promise<void>;
}

export const StorageSettingsView: React.FC<StorageSettingsViewProps> = ({
  stats,
  settings,
  records,
  onRefreshData,
  onSaveSettings,
}) => {
  const {
    t,
    lang,
    numerals,
    setLang,
    setNumerals,
    fmtNum,
    fmtDate,
    fmtBytes,
    directionLabel,
    priorityLabel,
    securityLabel,
    statusLabel,
  } = useLocale();

  const importInputRef = useRef<HTMLInputElement>(null);
  const [statusMessage, setStatusMessage] = useState<{type: 'success' | 'error'; text: string} | null>(
    null,
  );
  const [busy, setBusy] = useState(false);

  const [ministryName, setMinistryName] = useState(settings.ministryName || '');
  const [deptName, setDeptName] = useState(settings.departmentName || '');
  const [empName, setEmpName] = useState(settings.defaultEmployeeName || '');
  const [showHijri, setShowHijri] = useState(settings.showHijriDates);

  useEffect(() => {
    setMinistryName(settings.ministryName || '');
    setDeptName(settings.departmentName || '');
    setEmpName(settings.defaultEmployeeName || '');
    setShowHijri(settings.showHijriDates);
  }, [settings]);

  const handleLinkFolder = async () => {
    setBusy(true);
    setStatusMessage(null);
    try {
      const res = await linkLocalWindowsFolder();
      await onRefreshData();
      setStatusMessage({
        type: 'success',
        text: t(
          `تم ربط المجلد المحلي "${res.folderName}" بنجاح. (تمت مزامنة ${fmtNum(res.syncedCount)} ملف، واستيراد ${fmtNum(res.importedCount)} سجل موجود مسبقاً).`,
          `Linked local folder "${res.folderName}" successfully. (${fmtNum(res.syncedCount)} files synced, ${fmtNum(res.importedCount)} records imported).`,
        ),
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : t(
                'تعذر فتح منتقي المجلدات. افتح التطبيق بنافذة مستقلة في متصفح Edge أو Chrome على ويندوز لتفعيل الحفظ المباشر على القرص.',
                'Could not open folder picker. Open this app as an installed Windows PWA or standalone Edge/Chrome tab.',
              ),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRegrantPermission = async () => {
    setBusy(true);
    setStatusMessage(null);
    try {
      const handle = await getSavedFolderHandle();
      const perm = await checkFolderPermission(handle, true);
      await onRefreshData();
      if (perm === 'granted') {
        setStatusMessage({
          type: 'success',
          text: t(
            'تم تفعيل صلاحية القراءة والكتابة للمجلد المحلي بنجاح.',
            'Read/write folder permission granted successfully.',
          ),
        });
      } else {
        setStatusMessage({
          type: 'error',
          text: t('لم يتم منح صلاحية الوصول للمجلد.', 'Folder access permission was not granted.'),
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUnlinkFolder = async () => {
    await unlinkLocalWindowsFolder();
    await onRefreshData();
    setStatusMessage({
      type: 'success',
      text: t(
        'تم فك ارتباط المجلد المحلي. تبقى بياناتك محفوظة في قاعدة البيانات الداخلية للبرنامج.',
        'Unlinked local folder. Your records remain safely saved in internal storage.',
      ),
    });
  };

  const handleExportCsv = () => {
    const headers = [
      t('رقم الصادر / الوارد', 'Registry No.'),
      t('الاتجاه', 'Direction'),
      t('العدد الرسمي للكتاب', 'Official Letter No.'),
      t('التاريخ الرسمي للكتاب', 'Official Letter Date'),
      t('تاريخ الصادر / الوارد', 'Outgoing / Incoming Date'),
      t('الجهة المرسلة', 'Sender Entity'),
      t('الجهة المستلمة', 'Recipient Entity'),
      t('الموضوع', 'Subject'),
      t('التصنيف', 'Folder / Category'),
      t('الحالة', 'Status'),
      t('الأهمية', 'Priority'),
      t('السرية', 'Security'),
      t('موقع الحفظ الورقي', 'Physical Location'),
      t('عدد المرفقات', 'Attachments Count'),
    ];
    const escapeCell = (val: string | number) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = records.map((r) => [
      fmtNum(r.registryNumber),
      directionLabel(r.direction),
      fmtNum(r.documentNumber),
      fmtDate(r.documentDate),
      fmtDate(r.registrationDate),
      r.senderEntity,
      r.recipientEntity,
      r.subject,
      r.classification,
      statusLabel(r.status),
      priorityLabel(r.priority),
      securityLabel(r.security),
      r.physicalLocation || '',
      fmtNum(r.attachments.length),
    ]);
    const csvContent =
      '\uFEFF' + [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');

    const todayStr = getLocalTodayIso();
    const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      lang === 'en'
        ? `archive_registry_${todayStr}.csv`
        : `سجل_الصادر_والوارد_${todayStr}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleExportJson = async () => {
    const todayStr = getLocalTodayIso();
    const json = await exportArchiveJsonBundle();
    const blob = new Blob([json], {type: 'application/json;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      lang === 'en'
        ? `archive_backup_${todayStr}.json`
        : `نسخة_احتياطية_الأرشيف_${todayStr}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleImportJson = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    setStatusMessage(null);
    try {
      const text = await file.text();
      const addedCount = await importArchiveJsonBundle(text);
      await onRefreshData();
      setStatusMessage({
        type: 'success',
        text: t(
          `تم استيراد ${fmtNum(addedCount)} سجل جديد من النسخة الاحتياطية بنجاح.`,
          `Imported ${fmtNum(addedCount)} new record(s) from backup successfully.`,
        ),
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : t('تعذر قراءة ملف النسخة الاحتياطية.', 'Could not parse backup file.'),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDepartmentSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSettings({
      ...settings,
      ministryName: ministryName.trim(),
      departmentName: deptName.trim(),
      defaultEmployeeName: empName.trim(),
      showHijriDates: showHijri,
      language: lang,
      numeralSystem: numerals,
    });
    setStatusMessage({
      type: 'success',
      text: t('تم حفظ إعدادات الدائرة واللغة والأرقام بنجاح.', 'Department, language & numeral settings saved.'),
    });
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-8 max-w-5xl">
      <div className="rounded-xl border border-stone-200/85 dark:border-slate-800 bg-white/86 dark:bg-slate-900/88 backdrop-blur-md p-5">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          {t(
            'مساحة الخزن المفتوحة والنسخ الاحتياطي وإعدادات الدائرة',
            'Open Disk Storage, Backups & Department Settings',
          )}
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
          {t(
            'يعتمد البرنامج على التخزين المحلي داخل جهازك بدون قيود سحابية، مع إمكانية ربط مجلد مباشر على القرص الصلب في ويندوز 10 و 11.',
            'Works 100% locally with no cloud quotas, plus direct unlimited folder linking on Windows 10 & 11.',
          )}
        </p>
      </div>

      {statusMessage && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            statusMessage.type === 'success'
              ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
              : 'border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Windows Unlimited Local Disk Vault */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
              <HardDrive className="w-5 h-5 text-blue-700 dark:text-blue-400" />
              <h3>
                {t(
                  'ربط مجلد أرشيف على القرص الصلب في ويندوز (مساحة خزن مفتوحة)',
                  'Link Windows Hard Drive Folder (Unlimited Local Storage)',
                )}
              </h3>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {t(
                'اختر أي مجلد على جهازك (مثل D:\\Archive أو قرص خارجي أو مجلد شبكة)، وسيقوم البرنامج بحفظ جميع ملفات PDF و Word و Excel والصور مباشرة داخل مجلدات منظمة حسب النوع والسنة ورقم القيد، لتكون المساحة المتاحة مفتوحة بحجم القرص الصلب نفسه.',
                'Choose any folder on your PC (e.g. D:\\Archive, external drive, or network share). All PDF, Word, Excel, and image files are organized automatically by type, year, and registry number with capacity limited only by your hard drive.',
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {stats.linkedFolderName && stats.folderPermissionState === 'prompt' && (
              <button
                type="button"
                onClick={() => void handleRegrantPermission()}
                disabled={busy}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>
                  {t(`إعادة تفعيل المجلد (${stats.linkedFolderName})`, `Re-enable Folder (${stats.linkedFolderName})`)}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleLinkFolder()}
              disabled={busy}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-medium hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
            >
              <FolderOpen className="w-4 h-4" />
              <span>
                {stats.linkedFolderName
                  ? t('تغيير المجلد المحلي', 'Change Local Folder')
                  : t('اختيار مجلد على الحاسوب', 'Choose PC Folder')}
              </span>
            </button>
            {stats.linkedFolderName && (
              <button
                type="button"
                onClick={() => void handleUnlinkFolder()}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {t('فك الارتباط', 'Unlink')}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-200 dark:border-slate-800 text-sm">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {t('حالة المجلد المحلي', 'Local Folder Status')}
            </div>
            <div className="font-semibold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-1.5">
              {stats.linkedFolderName ? (
                <>
                  <CheckCircle2
                    className={`w-4 h-4 ${
                      stats.folderPermissionState === 'granted' ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  />
                  <span>
                    {stats.linkedFolderName} (
                    {stats.folderPermissionState === 'granted'
                      ? t('متصل ونشط', 'Connected & Active')
                      : t('بانتظار الإذن', 'Permission Needed')}
                    )
                  </span>
                </>
              ) : (
                <span className="text-slate-600 dark:text-slate-400">
                  {t('غير مربوط بعد (يعمل على الخزن الداخلي)', 'Not linked yet (using internal storage)')}
                </span>
              )}
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {t('السجلات والملفات المؤرشفة', 'Archived Records & Files')}
            </div>
            <div className="font-semibold font-mono-num text-slate-900 dark:text-slate-100 mt-1">
              {fmtNum(stats.totalRecords)} {t('كتاب', 'records')} · {fmtNum(stats.totalFiles)}{' '}
              {t('ملف', 'files')} ({fmtBytes(stats.totalAttachmentsBytes)})
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {t('الخزن الداخلي الفوري (IndexedDB)', 'Internal Storage (IndexedDB)')}
            </div>
            <div className="font-semibold font-mono-num text-slate-900 dark:text-slate-100 mt-1">
              {t('مستخدم', 'Used')} {fmtBytes(stats.indexedDbUsedBytes)}
              {stats.indexedDbQuotaBytes > 0
                ? ` ${t('من أصل', 'of')} ${fmtBytes(stats.indexedDbQuotaBytes)}`
                : ''}
            </div>
          </div>
        </div>
      </section>

      {/* Export & Backups */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-6 space-y-4">
        <div className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
          <Database className="w-5 h-5 text-blue-700 dark:text-blue-400" />
          <h3>{t('تصدير السجلات والنسخ الاحتياطي', 'Export & Backups')}</h3>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{t('تصدير سجل Excel (CSV)', 'Export Excel CSV')}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportJson()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{t('حفظ نسخة احتياطية للفهرس (JSON)', 'Save JSON Index Backup')}</span>
          </button>

          <input
            ref={importInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={(e) => {
              void handleImportJson(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            disabled={busy}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{t('استيراد نسخة احتياطية (JSON)', 'Import JSON Backup')}</span>
          </button>

        </div>
      </section>

      {/* Department, Language & Numeral Preferences */}
      <form
        onSubmit={handleSaveDepartmentSettings}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-6 space-y-5"
      >
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
          {t('إعدادات الدائرة واللغة والأرقام والتاريخ', 'Department, Language, Numerals & Date Settings')}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {t('لغة واجهة البرنامج', 'Interface Language')}
            </label>
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setLang('ar')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  lang === 'ar'
                    ? 'bg-white dark:bg-slate-900 text-blue-800 dark:text-blue-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                العربية (RTL)
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  lang === 'en'
                    ? 'bg-white dark:bg-slate-900 text-blue-800 dark:text-blue-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                English (LTR)
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {t('نوع الأرقام المعروضة في السجلات والتواريخ', 'Display Numeral Format')}
            </label>
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setNumerals('arab')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  numerals === 'arab'
                    ? 'bg-white dark:bg-slate-900 text-blue-800 dark:text-blue-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t('أرقام عربية (٠١٢٣)', 'Arabic-Indic (٠١٢٣)')}
              </button>
              <button
                type="button"
                onClick={() => setNumerals('latn')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  numerals === 'latn'
                    ? 'bg-white dark:bg-slate-900 text-blue-800 dark:text-blue-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t('أرقام إنجليزية (0123)', 'English Digits (0123)')}
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {t('اسم الوزارة / الجهة العليا (للترويسة الرسمية)', 'Ministry / Parent Authority (Letterhead)')}
            </label>
            <input
              type="text"
              value={ministryName}
              onChange={(e) => setMinistryName(e.target.value)}
              placeholder={t('أدخل اسم الوزارة أو الجهة العليا', 'Enter ministry or authority name')}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {t('اسم الدائرة / المديرية والشعبة', 'Directorate / Department Name')}
            </label>
            <input
              type="text"
              value={deptName}
              onChange={(e) => setDeptName(e.target.value)}
              placeholder={t('أدخل اسم الدائرة والشعبة', 'Enter department or division name')}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {t('اسم الموظف الافتراضي في سجل التدقيق', 'Default Audit Employee Name')}
            </label>
            <input
              type="text"
              value={empName}
              onChange={(e) => setEmpName(e.target.value)}
              placeholder={t('أدخل اسم الموظف المسؤول', 'Enter responsible archivist name')}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={showHijri}
            onChange={(e) => setShowHijri(e.target.checked)}
            className="w-4 h-4 rounded border-slate-300 text-blue-700"
          />
          <span>
            {t(
              'عرض التاريخ الهجري المرافق للتاريخ الميلادي',
              'Show accompanying Hijri date alongside Gregorian dates',
            )}
          </span>
        </label>

        <div className="pt-2">
          <button
            type="submit"
            className="px-5 py-2 rounded-lg bg-blue-700 text-white text-sm font-medium hover:bg-blue-800 cursor-pointer"
          >
            {t('حفظ الإعدادات', 'Save Settings')}
          </button>
        </div>
      </form>

      {/* Institutional & Developer Credit */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
        <div>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {t('جمهورية العراق — المحكمة الاتحادية العليا', 'Republic of Iraq — Federal Supreme Court')}
          </span>
          <span className="mx-2 text-slate-300 dark:text-slate-700">|</span>
          <span>{t('نظام أرشفة الكتب الصادرة والواردة', 'Official Correspondence Archive System')}</span>
        </div>
        <div>
          <span>{t('الاعداد والتطوير:', 'Prepared & Developed by:')} </span>
          <span className="font-bold text-blue-900 dark:text-blue-300">
            {t('مهند علي هاشم', 'Muhannad Ali Hashim')}
          </span>
        </div>
      </section>
    </div>
  );
};
