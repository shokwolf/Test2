import {
  Download,
  Edit3,
  Eye,
  FileImage,
  FileSpreadsheet,
  FileText,
  Link2,
  MessageSquarePlus,
  Paperclip,
  Printer,
  QrCode,
  Table,
  Trash2,
  X,
} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {getAttachmentBlob} from '../services/storageVault';
import type {AttachmentRecord, CorrespondenceRecord, MarginNote, WorkflowStatus} from '../types/archive';
import {getLocalTodayIso, isRecordOverdue, STATUS_LABELS} from '../utils/arabicFormats';
import {useLocale} from '../utils/i18n';

interface RecordDetailPanelProps {
  record: CorrespondenceRecord | null;
  allRecords: CorrespondenceRecord[];
  showHijriDates: boolean;
  defaultEmployeeName: string;
  onClose: () => void;
  onEdit: (record: CorrespondenceRecord) => void;
  onDelete: (recordId: string) => Promise<void>;
  onSelectRecord: (record: CorrespondenceRecord) => void;
  onQuickUpdateStatus: (record: CorrespondenceRecord, nextStatus: WorkflowStatus, note: string) => Promise<void>;
  onAddMargin: (record: CorrespondenceRecord, margin: Omit<MarginNote, 'id'>) => Promise<void>;
  onPreviewAttachment: (att: AttachmentRecord) => void;
  onPrintRoutingCard: (record: CorrespondenceRecord) => void;
}

export const RecordDetailPanel: React.FC<RecordDetailPanelProps> = ({
  record,
  allRecords,
  showHijriDates,
  defaultEmployeeName,
  onClose,
  onEdit,
  onDelete,
  onSelectRecord,
  onQuickUpdateStatus,
  onAddMargin,
  onPreviewAttachment,
  onPrintRoutingCard,
}) => {
  const {
    t,
    isRtl,
    fmtNum,
    fmtDate,
    fmtHijri,
    fmtDateTime,
    fmtBytes,
    directionLabel,
    documentKindLabel,
    priorityLabel,
    securityLabel,
    statusLabel,
    actionLabel,
    deliveryLabel,
    attachmentKindLabel,
    marginTemplates,
  } = useLocale();

  const [nextStatus, setNextStatus] = useState<WorkflowStatus>(record?.status || 'in_progress');
  const [routingNote, setRoutingNote] = useState('');
  const [updating, setUpdating] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [showMarginForm, setShowMarginForm] = useState(false);
  const [marginAuthor, setMarginAuthor] = useState('');
  const [marginTarget, setMarginTarget] = useState('');
  const [marginText, setMarginText] = useState('');
  const [savingMargin, setSavingMargin] = useState(false);

  useEffect(() => {
    if (record) {
      setNextStatus(record.status);
      setRoutingNote('');
      setConfirmDelete(false);
      setShowMarginForm(false);
      setMarginAuthor('');
      setMarginTarget('');
      setMarginText('');
    }
  }, [record?.id, record?.status]);

  if (!record) return null;

  const linkedRecord = record.linkedRecordId
    ? allRecords.find((r) => r.id === record.linkedRecordId)
    : undefined;
  const reverseLinked = allRecords.filter((r) => r.linkedRecordId === record.id);
  const overdue = isRecordOverdue(record.dueDate, record.status);

  const handleDownloadAttachment = async (att: AttachmentRecord) => {
    const blob = await getAttachmentBlob(att.id, att.diskRelativePath);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = att.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);
    try {
      await onQuickUpdateStatus(record, nextStatus, routingNote.trim());
      setRoutingNote('');
    } finally {
      setUpdating(false);
    }
  };

  const handleMarginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!marginText.trim()) return;
    setSavingMargin(true);
    try {
      await onAddMargin(record, {
        author: marginAuthor.trim() || t('المسؤول المخول', 'Authorized Officer'),
        targetDepartment: marginTarget.trim() || record.recipientEntity,
        text: marginText.trim(),
        date: getLocalTodayIso(),
      });
      setMarginText('');
      setShowMarginForm(false);
    } finally {
      setSavingMargin(false);
    }
  };

  return (
    <aside
      className={`no-print w-full lg:w-[460px] xl:w-[500px] shrink-0 border-stone-200/85 dark:border-slate-800/85 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md flex flex-col h-full overflow-hidden ${
        isRtl ? 'border-r' : 'border-l'
      }`}
      aria-label={t('تفاصيل الكتاب', 'Record Details')}
    >
      {/* Top Action Strip */}
      <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono-num font-semibold text-blue-800 dark:text-blue-300">
              {fmtNum(record.registryNumber)}
            </span>
            <span aria-hidden="true">·</span>
            <span>{directionLabel(record.direction)}</span>
            <span aria-hidden="true">·</span>
            <span>{documentKindLabel(record.documentKind)}</span>
          </div>
          <h2 dir="auto" className="text-base font-bold text-slate-900 dark:text-slate-100 truncate mt-0.5">
            {record.subject}
          </h2>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onPrintRoutingCard(record)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title={t('طباعة ورقة الإحالة والهامش مع ختم QR', 'Print routing card with QR stamp')}
          >
            <QrCode className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
            <span className="hidden sm:inline">{t('إحالة QR', 'QR Card')}</span>
          </button>
          <button
            type="button"
            onClick={() => onPrintRoutingCard(record)}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title={t('طباعة بطاقة القيد', 'Print record')}
          >
            <Printer className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onEdit(record)}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title={t('تعديل', 'Edit')}
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title={t('إغلاق', 'Close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
        {/* Status & Urgency Summary Line */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span
            className={`font-semibold ${
              overdue
                ? 'text-red-700 dark:text-red-400'
                : record.status === 'completed' || record.status === 'archived'
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-blue-800 dark:text-blue-300'
            }`}
          >
            {t('الحالة:', 'Status:')} {overdue ? t('متأخر عن موعد الرد', 'Overdue') : statusLabel(record.status)}
          </span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <span
            className={
              record.priority === 'immediate'
                ? 'font-semibold text-red-700 dark:text-red-400'
                : record.priority === 'urgent'
                ? 'font-semibold text-amber-700 dark:text-amber-400'
                : 'text-slate-600 dark:text-slate-400'
            }
          >
            {t('الأهمية:', 'Priority:')} {priorityLabel(record.priority)}
          </span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <span className="text-slate-600 dark:text-slate-400">
            {t('السرية:', 'Security:')} {securityLabel(record.security)}
          </span>
        </div>

        {/* Core Metadata Grid */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm border-y border-slate-200 dark:border-slate-800 py-4">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {t('العدد الرسمي للكتاب', 'Official Letter No.')}
            </div>
            <div dir="auto" className="font-medium font-mono-num text-slate-900 dark:text-slate-100 mt-0.5">
              {fmtNum(record.documentNumber)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {t('التاريخ الرسمي للكتاب', 'Official Letter Date')}
            </div>
            <div className="font-medium font-mono-num text-slate-900 dark:text-slate-100 mt-0.5">
              {fmtDate(record.documentDate)}
              {showHijriDates && record.documentDate && (
                <div className="text-[11px] font-sans text-slate-500 dark:text-slate-400">
                  {fmtHijri(record.documentDate)}
                </div>
              )}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {record.direction === 'incoming'
                ? t('رقم الوارد', 'Incoming No.')
                : record.direction === 'outgoing'
                ? t('رقم الصادر', 'Outgoing No.')
                : t('رقم المذكرة', 'Memo No.')}
            </div>
            <div dir="auto" className="font-medium font-mono-num text-slate-900 dark:text-slate-100 mt-0.5">
              {fmtNum(record.registryNumber)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {record.direction === 'incoming'
                ? t('تاريخ الوارد', 'Incoming Date')
                : record.direction === 'outgoing'
                ? t('تاريخ الصادر', 'Outgoing Date')
                : t('تاريخ التسجيل', 'Registration Date')}
            </div>
            <div className="font-medium font-mono-num text-slate-900 dark:text-slate-100 mt-0.5">
              {fmtDate(record.registrationDate || record.documentDate)}
              {showHijriDates && (record.registrationDate || record.documentDate) && (
                <div className="text-[11px] font-sans text-slate-500 dark:text-slate-400">
                  {fmtHijri(record.registrationDate || record.documentDate)}
                </div>
              )}
            </div>
          </div>
          <div className="col-span-2">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {t('الجهة المرسلة', 'Sender Entity')}
            </div>
            <div dir="auto" className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
              {record.senderEntity}
            </div>
          </div>
          <div className="col-span-2">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {t('الجهة المستلمة / الشعبة المعنية', 'Recipient Entity / Department')}
            </div>
            <div dir="auto" className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
              {record.recipientEntity}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {t('الأضبارة / التصنيف', 'Folder / Category')}
            </div>
            <div dir="auto" className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
              {record.classification}
              {record.folderPageNumber ? ` (${t('ص', 'p.')} ${fmtNum(record.folderPageNumber)})` : ''}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {t('الإجراء المطلوب', 'Required Action')}
            </div>
            <div className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
              {actionLabel(record.actionRequired)}
            </div>
          </div>
          {record.folderType === 'personnel' && record.employeeName && (
            <div className="col-span-2">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t('إضبارة المنتسب الشخصية', 'Personnel File')}
              </div>
              <div dir="auto" className="font-semibold text-blue-800 dark:text-blue-300 mt-0.5">
                {record.employeeName}
                {record.employeeCode
                  ? ` — ${t('الرقم الوظيفي:', 'Code:')} ${fmtNum(record.employeeCode)}`
                  : ''}
              </div>
            </div>
          )}
          {record.deliveryMethod && (
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t('وسيلة التسليم', 'Delivery Method')}
              </div>
              <div className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                {deliveryLabel(record.deliveryMethod)}
              </div>
            </div>
          )}
          {record.signatoryName && (
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t('الموقّع المخول', 'Authorized Signatory')}
              </div>
              <div dir="auto" className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                {record.signatoryName}
              </div>
            </div>
          )}
          {record.dueDate && (
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t('الموعد النهائي للرد', 'Reply Due Date')}
              </div>
              <div
                className={`font-medium font-mono-num mt-0.5 ${
                  overdue ? 'text-red-700 dark:text-red-400' : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {fmtDate(record.dueDate)}
              </div>
            </div>
          )}
          {record.physicalLocation && (
            <div className="col-span-2">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t('موقع الحفظ الورقي', 'Physical Cabinet / Shelf')}
              </div>
              <div dir="auto" className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                {record.physicalLocation}
              </div>
            </div>
          )}
          {record.keywords.length > 0 && (
            <div className="col-span-2">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t('الكلمات المفتاحية', 'Keywords')}
              </div>
              <div dir="auto" className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">
                {record.keywords.join(' · ')}
              </div>
            </div>
          )}
        </div>

        {/* Summary */}
        {record.summary && (
          <div>
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              {t('خلاصة المضمون', 'Summary')}
            </h3>
            <p
              dir="auto"
              className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line"
            >
              {record.summary}
            </p>
          </div>
        )}

        {/* Iraqi Margins Section */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {t(
                `الهوامش والتوجيهات الإدارية (${fmtNum(record.margins?.length || 0)})`,
                `Administrative Margins & Directives (${fmtNum(record.margins?.length || 0)})`,
              )}
            </h3>
            <button
              type="button"
              onClick={() => setShowMarginForm((s) => !s)}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>{showMarginForm ? t('إلغاء', 'Cancel') : t('إضافة هامش', 'Add Margin')}</span>
            </button>
          </div>

          {showMarginForm && (
            <form
              onSubmit={handleMarginSubmit}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-2.5"
            >
              <div className="flex flex-wrap gap-1">
                {marginTemplates.slice(0, 4).map((tpl) => (
                  <button
                    key={tpl}
                    type="button"
                    onClick={() => setMarginText(tpl)}
                    className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] text-slate-700 dark:text-slate-300 hover:border-blue-500 cursor-pointer"
                  >
                    {tpl}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={marginAuthor}
                  onChange={(e) => setMarginAuthor(e.target.value)}
                  placeholder={t('المسؤول المهمِّش', 'Signing Officer')}
                  className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={marginTarget}
                  onChange={(e) => setMarginTarget(e.target.value)}
                  placeholder={t('القسم المحال إليه', 'Target Department')}
                  className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                />
              </div>
              <textarea
                rows={2}
                value={marginText}
                onChange={(e) => setMarginText(e.target.value)}
                placeholder={t('اكتب نص الهامش الإداري هنا...', 'Write directive / margin text...')}
                className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                required
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingMargin}
                  className="px-3 py-1.5 rounded bg-blue-700 text-white text-xs font-medium hover:bg-blue-800 cursor-pointer"
                >
                  {savingMargin ? t('جارٍ الحفظ...', 'Saving...') : t('حفظ الهامش', 'Save Margin')}
                </button>
              </div>
            </form>
          )}

          {record.margins && record.margins.length > 0 ? (
            <div className="space-y-2">
              {record.margins.map((m) => (
                <div
                  key={m.id}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-400">
                    <span dir="auto" className="font-semibold text-slate-900 dark:text-slate-100">
                      {m.author} {isRtl ? '←' : '→'} {m.targetDepartment}
                    </span>
                    <span className="font-mono-num">{fmtDate(m.date)}</span>
                  </div>
                  <p dir="auto" className="text-slate-800 dark:text-slate-200 leading-relaxed">
                    {m.text}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            !showMarginForm && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('لا توجد هوامش مسجلة لهذا الكتاب.', 'No margin notes recorded for this letter.')}
              </p>
            )
          )}
        </div>

        {/* Linked Correspondence */}
        {(linkedRecord || reverseLinked.length > 0) && (
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {t('الكتب المرتبطة (سلسلة المخاطبات)', 'Linked Correspondence Chain')}
            </h3>
            <div className="space-y-1.5">
              {linkedRecord && (
                <button
                  type="button"
                  onClick={() => onSelectRecord(linkedRecord)}
                  className={`w-full flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer ${
                    isRtl ? 'text-right' : 'text-left'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Link2 className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
                    <span dir="auto" className="truncate font-medium text-slate-900 dark:text-slate-100">
                      {fmtNum(linkedRecord.registryNumber)} · {linkedRecord.subject}
                    </span>
                  </span>
                  <span className="text-slate-500 shrink-0">{directionLabel(linkedRecord.direction)}</span>
                </button>
              )}
              {reverseLinked.map((child) => (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => onSelectRecord(child)}
                  className={`w-full flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer ${
                    isRtl ? 'text-right' : 'text-left'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Link2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span dir="auto" className="truncate font-medium text-slate-900 dark:text-slate-100">
                      {fmtNum(child.registryNumber)} · {child.subject}
                    </span>
                  </span>
                  <span className="text-slate-500 shrink-0">{directionLabel(child.direction)}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Digital Attachments */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300">
            {t(`المرفقات الرقمية (${fmtNum(record.attachments.length)})`, `Digital Attachments (${fmtNum(record.attachments.length)})`)}
          </h3>
          {record.attachments.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
              {t('لا توجد ملفات مرفقة بهذا الكتاب حالياً.', 'No files attached to this record.')}
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800">
              {record.attachments.map((att) => (
                <div key={att.id} className="flex items-center justify-between gap-2 px-3 py-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {att.kind === 'image' ? (
                      <FileImage className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : att.kind === 'excel' ? (
                      <Table className="w-4 h-4 text-emerald-700 shrink-0" />
                    ) : att.kind === 'word' ? (
                      <FileSpreadsheet className="w-4 h-4 text-blue-600 shrink-0" />
                    ) : att.kind === 'pdf' ? (
                      <FileText className="w-4 h-4 text-red-600 shrink-0" />
                    ) : (
                      <Paperclip className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p dir="auto" className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {att.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {attachmentKindLabel(att.kind)} · {fmtBytes(att.size)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPreviewAttachment(att)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:text-blue-700 dark:hover:text-blue-300 transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{t('فتح وقراءة', 'Open & Read')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDownloadAttachment(att)}
                      className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      title={t('تنزيل الملف', 'Download')}
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Routing / Status Update */}
        <form onSubmit={handleStatusSubmit} className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
          <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300">
            {t('تحديث حالة المعاملة', 'Update Workflow Status')}
          </h3>
          <div className="flex items-center gap-2">
            <select
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value as WorkflowStatus)}
              className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            >
              {(Object.keys(STATUS_LABELS) as WorkflowStatus[]).map((k) => (
                <option key={k} value={k}>
                  {statusLabel(k)}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={updating}
              className="px-3.5 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-medium hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {updating ? t('جارٍ التحديث...', 'Updating...') : t('حفظ الحالة', 'Save Status')}
            </button>
          </div>
          <input
            type="text"
            value={routingNote}
            onChange={(e) => setRoutingNote(e.target.value)}
            placeholder={
              defaultEmployeeName
                ? t(`ملاحظة حركة (باسم: ${defaultEmployeeName})`, `Action note (by: ${defaultEmployeeName})`)
                : t('ملاحظة حركة أو توجيه...', 'Action or routing note...')
            }
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
          />
        </form>

        {/* Audit Log */}
        <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300">
            {t('سجل التدقيق والحركات', 'Audit Trail')}
          </h3>
          <div className="space-y-2.5">
            {record.auditLog.map((entry) => (
              <div key={entry.id} className="text-xs space-y-0.5">
                <div className="flex items-center justify-between gap-2 text-slate-800 dark:text-slate-200 font-medium">
                  <span dir="auto">{entry.action}</span>
                  <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                    {fmtDateTime(entry.timestamp)}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {entry.actor ? `${t('بواسطة:', 'By:')} ${entry.actor}` : t('حركة مسجلة', 'Recorded action')}
                  {entry.notes ? ` — ${entry.notes}` : ''}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Delete Section */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400 hover:underline cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t('حذف هذا القيد ومرفقاته', 'Delete record & attachments')}</span>
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3 py-2">
              <span className="text-xs text-red-800 dark:text-red-200">
                {t('تأكيد الحذف النهائي؟', 'Confirm permanent deletion?')}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2.5 py-1 rounded text-xs text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800"
                >
                  {t('تراجع', 'Cancel')}
                </button>
                <button
                  type="button"
                  onClick={() => void onDelete(record.id)}
                  className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-medium hover:bg-red-700"
                >
                  {t('حذف نهائي', 'Delete')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
