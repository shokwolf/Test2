import {Building2, Search} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import type {CorrespondenceRecord} from '../types/archive';
import {isRecordOverdue, matchesSearchQuery} from '../utils/arabicFormats';
import {useLocale} from '../utils/i18n';

interface EntitiesDirectoryViewProps {
  records: CorrespondenceRecord[];
  onFilterByEntity: (entityName: string) => void;
}

interface EntitySummary {
  name: string;
  incomingCount: number;
  outgoingCount: number;
  pendingCount: number;
  overdueCount: number;
  lastDate: string;
}

export const EntitiesDirectoryView: React.FC<EntitiesDirectoryViewProps> = ({
  records,
  onFilterByEntity,
}) => {
  const {t, isRtl, fmtNum, fmtDate} = useLocale();
  const [query, setQuery] = useState('');

  const entities = useMemo(() => {
    const map = new Map<string, EntitySummary>();

    const touch = (name: string) => {
      const clean = name.trim();
      if (!clean) return null;
      let item = map.get(clean);
      if (!item) {
        item = {
          name: clean,
          incomingCount: 0,
          outgoingCount: 0,
          pendingCount: 0,
          overdueCount: 0,
          lastDate: '',
        };
        map.set(clean, item);
      }
      return item;
    };

    for (const r of records) {
      const isPending =
        r.status === 'registered' || r.status === 'in_progress' || r.status === 'awaiting_reply';
      const overdue = isRecordOverdue(r.dueDate, r.status);
      const recDate = r.registrationDate || r.documentDate;

      const sender = touch(r.senderEntity);
      if (sender) {
        if (r.direction === 'incoming') sender.incomingCount++;
        if (isPending) sender.pendingCount++;
        if (overdue) sender.overdueCount++;
        if (!sender.lastDate || recDate > sender.lastDate) sender.lastDate = recDate;
      }

      const recipient = touch(r.recipientEntity);
      if (recipient) {
        if (r.direction === 'outgoing') recipient.outgoingCount++;
        if (isPending && r.recipientEntity !== r.senderEntity) recipient.pendingCount++;
        if (!recipient.lastDate || recDate > recipient.lastDate) {
          recipient.lastDate = recDate;
        }
      }
    }

    return Array.from(map.values())
      .filter((e) => matchesSearchQuery([e.name], query))
      .sort(
        (a, b) =>
          b.incomingCount + b.outgoingCount - (a.incomingCount + a.outgoingCount) ||
          b.lastDate.localeCompare(a.lastDate),
      );
  }, [records, query]);

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-stone-200/85 dark:border-slate-800 bg-white/84 dark:bg-slate-900/86 backdrop-blur-md p-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {t('دليل المؤسسات والجهات المخاطَبة', 'Ministries & Institutions Directory')}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            {t(
              'اضغط على أي وزارة أو دائرة لعرض كافة الكتب الصادرة والواردة المرتبطة بها',
              'Select any ministry, department, or entity to view all incoming & outgoing letters linked to it',
            )}
          </p>
        </div>
        <div className="relative w-full sm:w-80">
          <Search
            className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 pointer-events-none ${
              isRtl ? 'right-3' : 'left-3'
            }`}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('ابحث عن اسم مؤسسة أو قسم...', 'Search entity or department...')}
            className={`w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 text-sm text-slate-900 dark:text-slate-100 ${
              isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
            }`}
          />
        </div>
      </div>

      {entities.length === 0 ? (
        <div className="rounded-xl border border-stone-200/85 dark:border-slate-800 bg-white/86 dark:bg-slate-900/86 backdrop-blur-md p-10 text-center text-sm text-slate-600 dark:text-slate-400">
          {t('لا توجد جهات مطابقة للبحث.', 'No matching entities found.')}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-stone-200/85 dark:border-slate-800 bg-white/86 dark:bg-slate-900/86 backdrop-blur-md">
          <table className={`w-full border-collapse ${isRtl ? 'text-right' : 'text-left'}`}>
            <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-400">
              <tr>
                <th className="py-3 px-4">{t('المؤسسة / الجهة', 'Institution / Entity')}</th>
                <th className="py-3 px-4 whitespace-nowrap">{t('وارد منها', 'Incoming From')}</th>
                <th className="py-3 px-4 whitespace-nowrap">{t('صادر إليها', 'Outgoing To')}</th>
                <th className="py-3 px-4 whitespace-nowrap">{t('قيد المتابعة', 'In Progress')}</th>
                <th className="py-3 px-4 whitespace-nowrap">{t('آخر مخاطبة', 'Last Correspondence')}</th>
                <th className="py-3 px-4 whitespace-nowrap">{t('إجراء', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {entities.map((ent) => (
                <tr key={ent.name} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                    <div className="flex items-center gap-2.5">
                      <Building2 className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                      <span dir="auto">{ent.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono-num text-slate-700 dark:text-slate-300">
                    {fmtNum(ent.incomingCount)}
                  </td>
                  <td className="py-3 px-4 font-mono-num text-slate-700 dark:text-slate-300">
                    {fmtNum(ent.outgoingCount)}
                  </td>
                  <td className="py-3 px-4 font-mono-num">
                    <span
                      className={
                        ent.overdueCount > 0
                          ? 'text-red-700 dark:text-red-400 font-semibold'
                          : 'text-slate-700 dark:text-slate-300'
                      }
                    >
                      {fmtNum(ent.pendingCount)}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono-num text-xs text-slate-500 dark:text-slate-400">
                    {fmtDate(ent.lastDate)}
                  </td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => onFilterByEntity(ent.name)}
                      className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
                    >
                      {t('عرض الكتب', 'View Letters')}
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
