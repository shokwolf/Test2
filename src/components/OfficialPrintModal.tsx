import {Printer, X} from 'lucide-react';
import {QRCodeSVG} from 'qrcode.react';
import React, {useEffect} from 'react';
import type {AppSettings, CorrespondenceRecord} from '../types/archive';
import {getLocalTodayIso} from '../utils/arabicFormats';
import {useLocale} from '../utils/i18n';
import {CourtEmblem} from './CourtEmblem';

export type OfficialPrintPayload =
  | {mode: 'routing_card'; record: CorrespondenceRecord}
  | {mode: 'handoff_sheet'; records: CorrespondenceRecord[]};

interface OfficialPrintModalProps {
  payload: OfficialPrintPayload | null;
  settings: AppSettings;
  onClose: () => void;
}

export const OfficialPrintModal: React.FC<OfficialPrintModalProps> = ({
  payload,
  settings,
  onClose,
}) => {
  const {
    t,
    isRtl,
    fmtNum,
    fmtDate,
    fmtHijri,
    directionLabel,
    documentKindLabel,
    priorityLabel,
    securityLabel,
  } = useLocale();

  useEffect(() => {
    if (!payload) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [payload, onClose]);

  if (!payload) return null;

  const today = getLocalTodayIso();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 overflow-y-auto print:static print:inset-auto print:block print:bg-white print:p-0 print:overflow-visible"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white text-slate-900 shadow-2xl overflow-hidden print:max-w-none print:max-h-none print:overflow-visible print:border-0 print:rounded-none print:shadow-none">
        <div className="no-print flex items-center justify-between gap-4 px-6 py-3.5 border-b border-slate-200 bg-slate-50">
          <h3 className="text-sm font-bold text-slate-900">
            {payload.mode === 'routing_card'
              ? t(
                  'معاينة الطباعة — ورقة القيد والهامش وختم QR',
                  'Print Preview — Official Routing Card & QR Stamp',
                )
              : t(
                  `معاينة الطباعة — كشف ذمة تسليم البريد (${fmtNum(payload.records.length)} كتاب)`,
                  `Print Preview — Mail Handoff Manifest (${fmtNum(payload.records.length)} letters)`,
                )}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{t('طباعة A4', 'Print A4')}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200"
              aria-label={t('إغلاق', 'Close')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-8 bg-white text-slate-900 print:overflow-visible print:p-0">
          {/* Official Letterhead */}
          <div className="flex items-start justify-between gap-4 border-b-2 border-slate-900 pb-4 mb-6">
            <div className="flex items-center gap-3.5">
              <CourtEmblem size="lg" />
              <div className="space-y-0.5">
                <div className="text-center w-fit">
                  <div className="text-lg text-slate-800 font-calligraphy leading-[1.35]">
                    {t('جمهورية العراق', 'Republic of Iraq')}
                  </div>
                  <div className="text-2xl text-slate-950 font-calligraphy leading-[1.4]">
                    {t('المحكمة الاتحادية العليا', 'Federal Supreme Court')}
                  </div>
                </div>
                {settings.ministryName && (
                  <div className="text-xs font-semibold text-slate-800">{settings.ministryName}</div>
                )}
                <div className="text-sm font-semibold text-slate-800">
                  {settings.departmentName || t('ديوان الأرشفة — الصادرة والواردة', 'Diwan Archive — Correspondence')}
                </div>
                <div className="text-xs text-slate-600">
                  {t('تاريخ الطباعة:', 'Print Date:')} {fmtDate(today)}
                  {settings.showHijriDates ? ` — ${fmtHijri(today)}` : ''}
                </div>
              </div>
            </div>

            {payload.mode === 'routing_card' && (
              <div className="flex items-center gap-3 border border-slate-300 rounded-lg p-2.5 bg-slate-50">
                <QRCodeSVG
                  value={JSON.stringify({
                    reg: payload.record.registryNumber,
                    regDate: payload.record.registrationDate,
                    doc: payload.record.documentNumber,
                    docDate: payload.record.documentDate,
                    dir: directionLabel(payload.record.direction),
                    subj: payload.record.subject.slice(0, 60),
                  })}
                  size={74}
                />
                <div className="text-xs space-y-0.5">
                  <div className="font-bold text-blue-900">
                    {t('ختم', 'Stamp:')} {directionLabel(payload.record.direction)}
                  </div>
                  <div className="font-mono-num font-bold">{fmtNum(payload.record.registryNumber)}</div>
                  <div className="font-mono-num text-[11px] text-slate-600">
                    {payload.record.direction === 'incoming'
                      ? `${t('تاريخ الوارد:', 'Incoming Date:')} ${fmtDate(payload.record.registrationDate || payload.record.documentDate)}`
                      : payload.record.direction === 'outgoing'
                      ? `${t('تاريخ الصادر:', 'Outgoing Date:')} ${fmtDate(payload.record.registrationDate || payload.record.documentDate)}`
                      : fmtDate(payload.record.registrationDate || payload.record.documentDate)}
                  </div>
                </div>
              </div>
            )}
          </div>

          {payload.mode === 'routing_card' ? (
            <div className="space-y-6">
              <div className="text-center">
                <h2 className="text-lg font-bold underline underline-offset-4">
                  {t('بطاقة قيد وتهميش وإحالة كتاب رسمي', 'Official Letter Registration & Routing Card')}
                </h2>
              </div>

              <table className="w-full border-collapse border border-slate-400 text-sm">
                <tbody>
                  <tr>
                    <td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold w-40">
                      {payload.record.direction === 'incoming'
                        ? t('رقم الوارد', 'Incoming No.')
                        : payload.record.direction === 'outgoing'
                        ? t('رقم الصادر', 'Outgoing No.')
                        : t('رقم المذكرة', 'Memo No.')}
                    </td>
                    <td dir="auto" className="border border-slate-400 px-3 py-2 font-mono-num">
                      {fmtNum(payload.record.registryNumber)}
                    </td>
                    <td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold w-40">
                      {payload.record.direction === 'incoming'
                        ? t('تاريخ الوارد', 'Incoming Date')
                        : payload.record.direction === 'outgoing'
                        ? t('تاريخ الصادر', 'Outgoing Date')
                        : t('تاريخ التسجيل', 'Registration Date')}
                    </td>
                    <td className="border border-slate-400 px-3 py-2 font-mono-num">
                      {fmtDate(payload.record.registrationDate || payload.record.documentDate)}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold">
                      {t('العدد الرسمي للكتاب', 'Official Letter No.')}
                    </td>
                    <td dir="auto" className="border border-slate-400 px-3 py-2 font-mono-num">
                      {fmtNum(payload.record.documentNumber)}
                    </td>
                    <td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold">
                      {t('التاريخ الرسمي للكتاب', 'Official Letter Date')}
                    </td>
                    <td className="border border-slate-400 px-3 py-2 font-mono-num">
                      {fmtDate(payload.record.documentDate)}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold">
                      {t('نوع الكتاب / الأمر', 'Document Kind')}
                    </td>
                    <td className="border border-slate-400 px-3 py-2" colSpan={3}>
                      {documentKindLabel(payload.record.documentKind)} ({directionLabel(payload.record.direction)})
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold">
                      {t('الجهة المرسلة', 'Sender Entity')}
                    </td>
                    <td dir="auto" className="border border-slate-400 px-3 py-2" colSpan={3}>
                      {payload.record.senderEntity}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold">
                      {t('الجهة المستلمة / القسم', 'Recipient / Department')}
                    </td>
                    <td dir="auto" className="border border-slate-400 px-3 py-2" colSpan={3}>
                      {payload.record.recipientEntity}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold">
                      {t('موضوع الكتاب (م /)', 'Subject')}
                    </td>
                    <td dir="auto" className="border border-slate-400 px-3 py-2 font-bold" colSpan={3}>
                      {payload.record.subject}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold">
                      {t('الأضبارة وموقع الحفظ', 'Folder & Filing Ref.')}
                    </td>
                    <td dir="auto" className="border border-slate-400 px-3 py-2">
                      {payload.record.classification}
                      {payload.record.employeeName ? ` (${payload.record.employeeName})` : ''}
                      {payload.record.folderPageNumber
                        ? ` — ${t('ص', 'p.')} ${fmtNum(payload.record.folderPageNumber)}`
                        : ''}
                    </td>
                    <td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold">
                      {t('الأهمية والسرية', 'Priority & Security')}
                    </td>
                    <td className="border border-slate-400 px-3 py-2">
                      {priorityLabel(payload.record.priority)} / {securityLabel(payload.record.security)}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="space-y-2">
                <h3 className="text-sm font-bold border-b border-slate-300 pb-1">
                  {t('الهوامش والتوجيهات الإدارية', 'Administrative Margins & Directives')}
                </h3>
                {payload.record.margins && payload.record.margins.length > 0 ? (
                  <div className="space-y-2">
                    {payload.record.margins.map((m) => (
                      <div key={m.id} className="border border-slate-300 rounded p-3 text-sm">
                        <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                          <span dir="auto">
                            {m.author} {isRtl ? '←' : '→'} {m.targetDepartment}
                          </span>
                          <span className="font-mono-num">{fmtDate(m.date)}</span>
                        </div>
                        <div dir="auto">{m.text}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="h-32 border border-dashed border-slate-400 rounded p-3 text-xs text-slate-400">
                    {t(
                      'مساحة مخصصة للهامش الخطي وتوقيع السيد المدير العام / رئيس القسم:',
                      'Reserved space for written directives and General Director / Division Head signature:',
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-6 pt-8 text-center text-xs font-bold">
                <div className="space-y-8">
                  <div>{t('موظف الأرشفة / المسجِّل', 'Archivist / Registrar')}</div>
                  <div className="border-t border-slate-400 pt-1">
                    {payload.record.registeredBy || t('الاسم والتوقيع', 'Name & Signature')}
                  </div>
                </div>
                <div className="space-y-8">
                  <div>{t('المستلم في الشعبة المعنية', 'Division Recipient')}</div>
                  <div className="border-t border-slate-400 pt-1">
                    {t('الاسم والتوقيع والتاريخ', 'Name, Signature & Date')}
                  </div>
                </div>
                <div className="space-y-8">
                  <div>{t('مصادقة مدير الديوان / القسم', 'Department Head Approval')}</div>
                  <div className="border-t border-slate-400 pt-1">{t('التوقيع والختم', 'Signature & Stamp')}</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="text-center">
                <h2 className="text-lg font-bold underline underline-offset-4">
                  {t(
                    'كشف ذمة تسليم واستلام البريد الرسمي (الصادرة والواردة)',
                    'Official Mail Handoff & Delivery Manifest',
                  )}
                </h2>
              </div>

              <table className="w-full border-collapse border border-slate-400 text-xs">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-400 px-2 py-2">{t('ت', '#')}</th>
                    <th className="border border-slate-400 px-2 py-2">
                      {t('رقم وتاريخ الصادر / الوارد', 'Incoming / Outgoing No. & Date')}
                    </th>
                    <th className="border border-slate-400 px-2 py-2">
                      {t('العدد والتاريخ الرسمي للكتاب', 'Official Letter No. & Date')}
                    </th>
                    <th className="border border-slate-400 px-2 py-2">
                      {t('الجهة المرسلة / المستلمة', 'Sender / Recipient')}
                    </th>
                    <th className="border border-slate-400 px-2 py-2">{t('موضوع الكتاب', 'Subject')}</th>
                    <th className="border border-slate-400 px-2 py-2 w-32">
                      {t('اسم المستلم', 'Recipient Name')}
                    </th>
                    <th className="border border-slate-400 px-2 py-2 w-28">
                      {t('التوقيع والتاريخ', 'Signature & Date')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {payload.records.map((rec, idx) => (
                    <tr key={rec.id}>
                      <td className="border border-slate-400 px-2 py-2.5 text-center font-mono-num">
                        {fmtNum(idx + 1)}
                      </td>
                      <td className="border border-slate-400 px-2 py-2.5 font-mono-num whitespace-nowrap">
                        {fmtNum(rec.registryNumber)}
                        <div className="text-[10px] text-slate-600">
                          {rec.direction === 'incoming'
                            ? `${t('تاريخ الوارد:', 'Incoming Date:')} ${fmtDate(rec.registrationDate || rec.documentDate)}`
                            : rec.direction === 'outgoing'
                            ? `${t('تاريخ الصادر:', 'Outgoing Date:')} ${fmtDate(rec.registrationDate || rec.documentDate)}`
                            : fmtDate(rec.registrationDate || rec.documentDate)}
                        </div>
                      </td>
                      <td className="border border-slate-400 px-2 py-2.5 font-mono-num whitespace-nowrap">
                        {fmtNum(rec.documentNumber)}
                        <div className="text-[10px] text-slate-600">{fmtDate(rec.documentDate)}</div>
                      </td>
                      <td dir="auto" className="border border-slate-400 px-2 py-2.5">
                        {rec.recipientEntity}
                      </td>
                      <td dir="auto" className="border border-slate-400 px-2 py-2.5">
                        {rec.subject}
                      </td>
                      <td className="border border-slate-400 px-2 py-2.5"></td>
                      <td className="border border-slate-400 px-2 py-2.5"></td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-between pt-8 text-xs font-bold">
                <div>
                  {t('مُعِدّ الكشف / معتمد البريد:', 'Prepared By:')}{' '}
                  {settings.defaultEmployeeName || '................................'}
                </div>
                <div>
                  {t(
                    'توقيع مسؤول شعبة الصادرة والواردة: ................................',
                    'Archive Officer Signature: ................................',
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
