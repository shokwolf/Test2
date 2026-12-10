import {FolderKanban, Search, UserCheck} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import type {CorrespondenceRecord} from '../types/archive';
import {matchesSearchQuery} from '../utils/arabicFormats';
import {useLocale} from '../utils/i18n';

interface FoldersDirectoryViewProps {
  records: CorrespondenceRecord[];
  onFilterByClassification: (classification: string) => void;
  onFilterByEmployee: (employeeQuery: string) => void;
}

interface SubjectFolderItem {
  name: string;
  count: number;
  attachmentsCount: number;
  lastDate: string;
  maxPage: string;
}

interface PersonnelFolderItem {
  employeeName: string;
  employeeCode: string;
  count: number;
  lastDate: string;
  maxPage: string;
}

export const FoldersDirectoryView: React.FC<FoldersDirectoryViewProps> = ({
  records,
  onFilterByClassification,
  onFilterByEmployee,
}) => {
  const {t, isRtl, fmtNum, fmtDate} = useLocale();
  const [tab, setTab] = useState<'subject' | 'personnel'>('subject');
  const [query, setQuery] = useState('');

  const subjectFolders = useMemo(() => {
    const map = new Map<string, SubjectFolderItem>();
    for (const r of records) {
      if (r.folderType === 'personnel') continue;
      const key = r.classification || 'غير مصنف';
      const existing = map.get(key) || {
        name: key,
        count: 0,
        attachmentsCount: 0,
        lastDate: '',
        maxPage: '',
      };
      existing.count++;
      existing.attachmentsCount += r.attachments.length;
      const recDate = r.registrationDate || r.documentDate;
      if (!existing.lastDate || recDate > existing.lastDate) {
        existing.lastDate = recDate;
      }
      if (r.folderPageNumber && (!existing.maxPage || Number(r.folderPageNumber) > Number(existing.maxPage))) {
        existing.maxPage = r.folderPageNumber;
      }
      map.set(key, existing);
    }
    return Array.from(map.values())
      .filter((f) => matchesSearchQuery([f.name], query))
      .sort((a, b) => b.count - a.count);
  }, [records, query]);

  const personnelFolders = useMemo(() => {
    const map = new Map<string, PersonnelFolderItem>();
    for (const r of records) {
      if (r.folderType !== 'personnel' && !r.employeeName) continue;
      const empName = (r.employeeName || r.subject).trim();
      const key = `${empName}__${r.employeeCode || ''}`;
      const existing = map.get(key) || {
        employeeName: empName,
        employeeCode: r.employeeCode || '—',
        count: 0,
        lastDate: '',
        maxPage: '',
      };
      existing.count++;
      const recDate = r.registrationDate || r.documentDate;
      if (!existing.lastDate || recDate > existing.lastDate) {
        existing.lastDate = recDate;
      }
      if (r.folderPageNumber && (!existing.maxPage || Number(r.folderPageNumber) > Number(existing.maxPage))) {
        existing.maxPage = r.folderPageNumber;
      }
      map.set(key, existing);
    }
    return Array.from(map.values())
      .filter((p) => matchesSearchQuery([p.employeeName, p.employeeCode], query))
      .sort((a, b) => b.count - a.count);
  }, [records, query]);

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-stone-200/85 dark:border-slate-800 bg-white/84 dark:bg-slate-900/86 backdrop-blur-md p-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {t(
              'نظام الأضابير (الموضوعات العامة وأضابير المنتسبين)',
              'Folders System (Subject Folders & Personnel Files)',
            )}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            {t(
              'تنظيم الأرشيف حسب الأضابير الموضوعية وأضابير الموظفين الشخصية مع متابعة تسلسل الصفحات',
              'Organize records by subject folders and employee personnel files with page sequence tracking',
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setTab('subject')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                tab === 'subject'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t(`أضابير الموضوعات (${fmtNum(subjectFolders.length)})`, `Subject Folders (${fmtNum(subjectFolders.length)})`)}
            </button>
            <button
              type="button"
              onClick={() => setTab('personnel')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                tab === 'personnel'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t(`أضابير المنتسبين (${fmtNum(personnelFolders.length)})`, `Personnel Files (${fmtNum(personnelFolders.length)})`)}
            </button>
          </div>

          <div className="relative w-64">
            <Search
              className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                isRtl ? 'right-3' : 'left-3'
              }`}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                tab === 'subject'
                  ? t('بحث في الأضابير...', 'Search folders...')
                  : t('بحث باسم المنتسب أو رقمه...', 'Search employee name or code...')
              }
              className={`w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 text-xs text-slate-900 dark:text-slate-100 ${
                isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
              }`}
            />
          </div>
        </div>
      </div>

      {tab === 'subject' ? (
        subjectFolders.length === 0 ? (
          <div className="rounded-xl border border-stone-200/85 dark:border-slate-800 bg-white/86 dark:bg-slate-900/86 backdrop-blur-md p-10 text-center text-sm text-slate-600 dark:text-slate-400">
            {t('لا توجد أضابير موضوعية مطابقة.', 'No matching subject folders.')}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {subjectFolders.map((folder) => (
              <button
                key={folder.name}
                type="button"
                onClick={() => onFilterByClassification(folder.name)}
                className={`rounded-xl border border-stone-200/85 dark:border-slate-800 bg-white/86 dark:bg-slate-900/86 backdrop-blur-md p-5 hover:border-blue-700 transition-colors space-y-3 cursor-pointer ${
                  isRtl ? 'text-right' : 'text-left'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FolderKanban className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0" />
                    <h3 dir="auto" className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {folder.name}
                    </h3>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono-num">
                    {fmtNum(folder.count)} {t('كتاب', 'records')}
                  </span>
                  <span>·</span>
                  <span className="font-mono-num">
                    {fmtNum(folder.attachmentsCount)} {t('ملف مرفق', 'files')}
                  </span>
                  {folder.maxPage && (
                    <>
                      <span>·</span>
                      <span className="font-mono-num">
                        {t(`آخر تسلسل: ص ${fmtNum(folder.maxPage)}`, `Last page: #${fmtNum(folder.maxPage)}`)}
                      </span>
                    </>
                  )}
                </div>
                <div className="text-[11px] font-mono-num text-slate-400">
                  {t('آخر تحديث:', 'Last updated:')} {fmtDate(folder.lastDate)}
                </div>
              </button>
            ))}
          </div>
        )
      ) : personnelFolders.length === 0 ? (
        <div className="rounded-xl border border-stone-200/85 dark:border-slate-800 bg-white/86 dark:bg-slate-900/86 backdrop-blur-md p-10 text-center text-sm text-slate-600 dark:text-slate-400">
          {t(
            'لا توجد أضابير شخصية للمنتسبين مسجلة بعد. عند قيد كتاب جديد اختر «إضبارة منتسب شخصية».',
            'No employee personnel files registered yet. Select "Personnel File" when creating a record.',
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-stone-200/85 dark:border-slate-800 bg-white/86 dark:bg-slate-900/86 backdrop-blur-md">
          <table className={`w-full border-collapse ${isRtl ? 'text-right' : 'text-left'}`}>
            <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-400">
              <tr>
                <th className="py-3 px-4">{t('اسم المنتسب', 'Employee Name')}</th>
                <th className="py-3 px-4">{t('الرقم الوظيفي', 'Employee Code')}</th>
                <th className="py-3 px-4">{t('عدد الأوامر والكتب', 'Letters Count')}</th>
                <th className="py-3 px-4">{t('آخر تسلسل صفحة', 'Last Page')}</th>
                <th className="py-3 px-4">{t('آخر تاريخ', 'Last Date')}</th>
                <th className="py-3 px-4">{t('إجراء', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {personnelFolders.map((p) => (
                <tr key={`${p.employeeName}-${p.employeeCode}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                      <span dir="auto">{p.employeeName}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono-num text-xs text-slate-600 dark:text-slate-400">
                    {fmtNum(p.employeeCode)}
                  </td>
                  <td className="py-3 px-4 font-mono-num">{fmtNum(p.count)}</td>
                  <td className="py-3 px-4 font-mono-num text-xs">
                    {p.maxPage ? `${t('ص', 'p.')} ${fmtNum(p.maxPage)}` : '—'}
                  </td>
                  <td className="py-3 px-4 font-mono-num text-xs text-slate-500">
                    {fmtDate(p.lastDate)}
                  </td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => onFilterByEmployee(p.employeeName)}
                      className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      {t('فتح الإضبارة', 'Open File')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
