import {
  FileImage,
  FileSpreadsheet,
  FileText,
  Paperclip,
  Table,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import React, {useEffect, useRef, useState} from 'react';
import {
  deleteAttachmentBlob,
  generateNextRegistryNumber,
  processUploadedFile,
} from '../services/storageVault';
import type {
  ActionRequired,
  AttachmentRecord,
  CorrespondenceDirection,
  CorrespondenceRecord,
  DeliveryMethod,
  DocumentKind,
  MarginNote,
  PriorityLevel,
  SecurityLevel,
  WorkflowStatus,
} from '../types/archive';
import {
  ACTION_LABELS,
  DEFAULT_CLASSIFICATIONS,
  DELIVERY_METHOD_LABELS,
  DOCUMENT_KIND_LABELS,
  getLocalTodayIso,
  PRIORITY_LABELS,
  SECURITY_LABELS,
  STATUS_LABELS,
} from '../utils/arabicFormats';
import {useLocale} from '../utils/i18n';
import {DateInputField} from './DateInputField';

interface DocumentFormModalProps {
  isOpen: boolean;
  editingRecord: CorrespondenceRecord | null;
  existingRecords: CorrespondenceRecord[];
  defaultEmployeeName: string;
  showHijriDates: boolean;
  initialDirection?: CorrespondenceDirection;
  onClose: () => void;
  onSave: (record: CorrespondenceRecord) => Promise<void>;
}

export const DocumentFormModal: React.FC<DocumentFormModalProps> = ({
  isOpen,
  editingRecord,
  existingRecords,
  defaultEmployeeName,
  showHijriDates,
  initialDirection = 'incoming',
  onClose,
  onSave,
}) => {
  const {
    t,
    lang,
    fmtNum,
    fmtHijri,
    fmtBytes,
    directionLabel,
    documentKindLabel,
    priorityLabel,
    securityLabel,
    statusLabel,
    actionLabel,
    deliveryLabel,
    marginTemplates,
  } = useLocale();

  const today = getLocalTodayIso();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const newlyUploadedIdsRef = useRef<string[]>([]);
  const removedAttachmentIdsRef = useRef<string[]>([]);

  const [recordId, setRecordId] = useState('');
  const [direction, setDirection] = useState<CorrespondenceDirection>(initialDirection);
  const [registryNumber, setRegistryNumber] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [documentDate, setDocumentDate] = useState('');
  const [registrationDate, setRegistrationDate] = useState('');
  const [documentKind, setDocumentKind] = useState<DocumentKind>('official_letter');
  const [senderEntity, setSenderEntity] = useState('');
  const [recipientEntity, setRecipientEntity] = useState('');
  const [signatoryName, setSignatoryName] = useState('');
  const [registeredBy, setRegisteredBy] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('courier');
  const [subject, setSubject] = useState('');
  const [summary, setSummary] = useState('');
  const [classification, setClassification] = useState('');
  const [folderType, setFolderType] = useState<'subject' | 'personnel'>('subject');
  const [employeeName, setEmployeeName] = useState('');
  const [employeeCode, setEmployeeCode] = useState('');
  const [folderPageNumber, setFolderPageNumber] = useState('');
  const [keywordsInput, setKeywordsInput] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('normal');
  const [security, setSecurity] = useState<SecurityLevel>('normal');
  const [status, setStatus] = useState<WorkflowStatus>('registered');
  const [actionRequired, setActionRequired] = useState<ActionRequired>('for_action');
  const [dueDate, setDueDate] = useState('');
  const [linkedRecordId, setLinkedRecordId] = useState('');
  const [physicalLocation, setPhysicalLocation] = useState('');
  const [retentionYears, setRetentionYears] = useState('');
  const [initialMarginAuthor, setInitialMarginAuthor] = useState('');
  const [initialMarginTarget, setInitialMarginTarget] = useState('');
  const [initialMarginText, setInitialMarginText] = useState('');
  const [attachments, setAttachments] = useState<AttachmentRecord[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const knownEntities = Array.from(
    new Set(
      existingRecords
        .flatMap((r) => [r.senderEntity, r.recipientEntity])
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );

  const knownClassifications = Array.from(
    new Set([...DEFAULT_CLASSIFICATIONS, ...existingRecords.map((r) => r.classification).filter(Boolean)]),
  );

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    newlyUploadedIdsRef.current = [];
    removedAttachmentIdsRef.current = [];

    if (editingRecord) {
      setRecordId(editingRecord.id);
      setDirection(editingRecord.direction);
      setRegistryNumber(editingRecord.registryNumber);
      setDocumentNumber(editingRecord.documentNumber);
      setDocumentDate(editingRecord.documentDate);
      setRegistrationDate(editingRecord.registrationDate);
      setDocumentKind(editingRecord.documentKind);
      setSenderEntity(editingRecord.senderEntity);
      setRecipientEntity(editingRecord.recipientEntity);
      setSignatoryName(editingRecord.signatoryName);
      setRegisteredBy(editingRecord.registeredBy);
      setDeliveryMethod(editingRecord.deliveryMethod || 'courier');
      setSubject(editingRecord.subject);
      setSummary(editingRecord.summary);
      setClassification(editingRecord.classification);
      setFolderType(editingRecord.folderType || 'subject');
      setEmployeeName(editingRecord.employeeName || '');
      setEmployeeCode(editingRecord.employeeCode || '');
      setFolderPageNumber(editingRecord.folderPageNumber || '');
      setKeywordsInput(editingRecord.keywords.join('، '));
      setPriority(editingRecord.priority);
      setSecurity(editingRecord.security);
      setStatus(editingRecord.status);
      setActionRequired(editingRecord.actionRequired);
      setDueDate(editingRecord.dueDate || '');
      setLinkedRecordId(editingRecord.linkedRecordId || '');
      setPhysicalLocation(editingRecord.physicalLocation || '');
      setRetentionYears(editingRecord.retentionYears ? String(editingRecord.retentionYears) : '');
      setInitialMarginAuthor('');
      setInitialMarginText('');
      setInitialMarginTarget('');
      setAttachments(editingRecord.attachments);
    } else {
      const newId = `rec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setRecordId(newId);
      setDirection(initialDirection);
      setDocumentNumber('');
      setDocumentDate('');
      setRegistrationDate('');
      setDocumentKind('official_letter');
      setSenderEntity('');
      setRecipientEntity('');
      setSignatoryName('');
      setRegisteredBy('');
      setDeliveryMethod('courier');
      setSubject('');
      setSummary('');
      setClassification('');
      setFolderType('subject');
      setEmployeeName('');
      setEmployeeCode('');
      setFolderPageNumber('');
      setKeywordsInput('');
      setPriority('normal');
      setSecurity('normal');
      setStatus('registered');
      setActionRequired(initialDirection === 'outgoing' ? 'for_archive' : 'for_action');
      setDueDate('');
      setLinkedRecordId('');
      setPhysicalLocation('');
      setRetentionYears('');
      setInitialMarginAuthor('');
      setInitialMarginTarget('');
      setInitialMarginText('');
      setAttachments([]);
      void generateNextRegistryNumber(initialDirection, today.slice(0, 4), existingRecords, lang).then(
        setRegistryNumber,
      );
    }
  }, [isOpen, editingRecord, initialDirection]);

  const handleDirectionChange = async (nextDir: CorrespondenceDirection) => {
    setDirection(nextDir);
    if (!editingRecord) {
      const year = (registrationDate || documentDate || today).slice(0, 4);
      const nextNum = await generateNextRegistryNumber(nextDir, year, existingRecords, lang);
      setRegistryNumber(nextNum);
    }
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setIsUploading(true);
    setErrorMsg('');
    try {
      const processed: AttachmentRecord[] = [];
      for (const file of Array.from(fileList)) {
        const att = await processUploadedFile(file, {
          id: recordId,
          direction,
          documentDate,
          registryNumber: registryNumber || recordId,
        });
        newlyUploadedIdsRef.current.push(att.id);
        processed.push(att);
      }
      setAttachments((prev) => [...prev, ...processed]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t('تعذر إرفاق الملفات.', 'Failed to attach files.'),
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveAttachment = async (attId: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== attId));
    if (newlyUploadedIdsRef.current.includes(attId)) {
      newlyUploadedIdsRef.current = newlyUploadedIdsRef.current.filter((id) => id !== attId);
      await deleteAttachmentBlob(attId).catch(() => undefined);
    } else if (editingRecord) {
      removedAttachmentIdsRef.current.push(attId);
    }
  };

  const handleCancelModal = async () => {
    if (isSaving || isUploading) return;
    for (const id of newlyUploadedIdsRef.current) {
      await deleteAttachmentBlob(id).catch(() => undefined);
    }
    newlyUploadedIdsRef.current = [];
    removedAttachmentIdsRef.current = [];
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving && !isUploading) {
        void handleCancelModal();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isSaving, isUploading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) {
      setErrorMsg(t('يرجى إدخال موضوع الكتاب.', 'Please enter the letter subject.'));
      return;
    }
    if (!senderEntity.trim() || !recipientEntity.trim()) {
      setErrorMsg(
        t('يرجى تحديد الجهة المرسلة والجهة المستلمة.', 'Please specify both sender and recipient.'),
      );
      return;
    }

    setIsSaving(true);
    setErrorMsg('');
    try {
      const now = new Date().toISOString();
      const linkedTarget = existingRecords.find((r) => r.id === linkedRecordId);
      const keywords = keywordsInput
        .split(/[،,؛;\n]+/)
        .map((k) => k.trim())
        .filter(Boolean);

      const effectiveRegDate = registrationDate || documentDate || today;
      const effectiveDocDate = documentDate || registrationDate || today;

      const margins: MarginNote[] = [...(editingRecord?.margins || [])];
      if (initialMarginText.trim()) {
        margins.unshift({
          id: `m_${Date.now()}`,
          author: initialMarginAuthor.trim() || t('المسؤول المخول', 'Authorized Officer'),
          targetDepartment: initialMarginTarget.trim() || recipientEntity.trim(),
          text: initialMarginText.trim(),
          date: effectiveRegDate,
        });
      }

      const newAuditEntry = {
        id: `aud_${Date.now()}`,
        timestamp: now,
        action: editingRecord
          ? t('تحديث بيانات الكتاب', 'Updated record details')
          : t(`تسجيل ${directionLabel(direction)} جديد`, `Registered new ${directionLabel(direction)}`),
        actor: registeredBy.trim() || defaultEmployeeName || t('موظف الأرشفة', 'Archivist'),
        notes: editingRecord ? `${t('الحالة:', 'Status:')} ${statusLabel(status)}` : undefined,
      };

      const recordToSave: CorrespondenceRecord = {
        id: recordId,
        registryNumber: registryNumber.trim() || recordId,
        direction,
        documentNumber: documentNumber.trim() || t('بدون رقم', 'Unnumbered'),
        documentDate: effectiveDocDate,
        registrationDate: effectiveRegDate,
        senderEntity: senderEntity.trim(),
        recipientEntity: recipientEntity.trim(),
        signatoryName: signatoryName.trim(),
        registeredBy: registeredBy.trim() || defaultEmployeeName,
        deliveryMethod,
        subject: subject.trim(),
        summary: summary.trim(),
        classification:
          folderType === 'personnel'
            ? 'أضابير المنتسبين الشخصية'
            : classification.trim() || 'غير مصنف',
        documentKind,
        folderType,
        employeeName: folderType === 'personnel' ? employeeName.trim() || undefined : undefined,
        employeeCode: folderType === 'personnel' ? employeeCode.trim() || undefined : undefined,
        folderPageNumber: folderPageNumber.trim() || undefined,
        margins,
        keywords,
        priority,
        security,
        status,
        actionRequired,
        dueDate: dueDate || undefined,
        linkedRecordId: linkedRecordId || undefined,
        linkedDocumentRef: linkedTarget
          ? `${linkedTarget.registryNumber} (${linkedTarget.documentNumber})`
          : undefined,
        physicalLocation: physicalLocation.trim() || undefined,
        retentionYears: Number(retentionYears) > 0 ? Number(retentionYears) : 10,
        attachments,
        auditLog: editingRecord ? [newAuditEntry, ...editingRecord.auditLog] : [newAuditEntry],
        createdAt: editingRecord?.createdAt || now,
        updatedAt: now,
        isDemo: editingRecord?.isDemo,
      };

      await onSave(recordToSave);
      for (const removedId of removedAttachmentIdsRef.current) {
        await deleteAttachmentBlob(removedId).catch(() => undefined);
      }
      newlyUploadedIdsRef.current = [];
      removedAttachmentIdsRef.current = [];
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t('حدث خطأ أثناء الحفظ.', 'An error occurred while saving.'),
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {editingRecord
                ? t('تعديل قيد كتاب رسمي', 'Edit Official Correspondence')
                : t('قيد وأرشفة كتاب رسمي جديد', 'Register & Archive New Correspondence')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t(
                'يدعم اللغتين العربية والإنجليزية، الأرقام والرموز، وملفات PDF وWord وExcel والصور',
                'Supports Arabic & English, numbers & symbols, and PDF, Word, Excel, PowerPoint & image files',
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleCancelModal()}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label={t('إغلاق', 'Close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {errorMsg && (
            <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-4 py-3 text-sm text-red-800 dark:text-red-200">
              {errorMsg}
            </div>
          )}

          {/* Section 1: Core Identification */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t(
                  '01. بيانات القيد والترقيم (الصادرة والواردة)',
                  '01. Official Letter & Registry Details',
                )}
              </h3>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                {(['incoming', 'outgoing', 'internal'] as CorrespondenceDirection[]).map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => void handleDirectionChange(dir)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      direction === dir
                        ? 'bg-white dark:bg-slate-900 text-blue-800 dark:text-blue-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {directionLabel(dir)}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('العدد الرسمي للكتاب', 'Official Letter No.')}
                </label>
                <input
                  type="text"
                  dir="auto"
                  value={documentNumber}
                  onChange={(e) => setDocumentNumber(e.target.value)}
                  placeholder={t('أدخل العدد الرسمي للكتاب', 'Enter official letter number')}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('التاريخ الرسمي للكتاب', 'Official Letter Date')}
                  </label>
                  <button
                    type="button"
                    onClick={() => setDocumentDate(today)}
                    className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    {t('اليوم', 'Today')}
                  </button>
                </div>
                <DateInputField
                  value={documentDate}
                  onChange={setDocumentDate}
                  ariaLabel={t('التاريخ الرسمي للكتاب', 'Official Letter Date')}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 text-sm font-mono-num text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                {showHijriDates && documentDate && (
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {t('هجري:', 'Hijri:')} {fmtHijri(documentDate)}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {direction === 'incoming'
                    ? t('رقم الوارد', 'Incoming No.')
                    : direction === 'outgoing'
                    ? t('رقم الصادر', 'Outgoing No.')
                    : t('رقم المذكرة', 'Memo No.')}
                </label>
                <input
                  type="text"
                  dir="auto"
                  value={registryNumber}
                  onChange={(e) => setRegistryNumber(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {direction === 'incoming'
                      ? t('تاريخ الوارد', 'Incoming Date')
                      : direction === 'outgoing'
                      ? t('تاريخ الصادر', 'Outgoing Date')
                      : t('تاريخ التسجيل', 'Registration Date')}
                  </label>
                  <button
                    type="button"
                    onClick={() => setRegistrationDate(today)}
                    className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    {t('اليوم', 'Today')}
                  </button>
                </div>
                <DateInputField
                  value={registrationDate}
                  onChange={setRegistrationDate}
                  ariaLabel={
                    direction === 'incoming'
                      ? t('تاريخ الوارد', 'Incoming Date')
                      : direction === 'outgoing'
                      ? t('تاريخ الصادر', 'Outgoing Date')
                      : t('تاريخ التسجيل', 'Registration Date')
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 text-sm font-mono-num text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                {showHijriDates && registrationDate && (
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {t('هجري:', 'Hijri:')} {fmtHijri(registrationDate)}
                  </p>
                )}
              </div>
            </div>
          </section>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* Section 2: Entities & Delivery */}
          <section className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t(
                '02. الجهات المخاطَبة ونوع الكتاب ووسيلة التسليم',
                '02. Sender, Recipient, Kind & Delivery Method',
              )}
            </h3>
            <datalist id="archive-entities-list">
              {knownEntities.map((entity) => (
                <option key={entity} value={entity} />
              ))}
            </datalist>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('الجهة المرسلة (المصدر)', 'Sender Entity (Source)')} <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  dir="auto"
                  list="archive-entities-list"
                  value={senderEntity}
                  onChange={(e) => setSenderEntity(e.target.value)}
                  placeholder={t('أدخل الجهة المرسلة...', 'Enter sender organization or department...')}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('الجهة المستلمة / الشعبة المعنية', 'Recipient Entity / Target Division')}{' '}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  dir="auto"
                  list="archive-entities-list"
                  value={recipientEntity}
                  onChange={(e) => setRecipientEntity(e.target.value)}
                  placeholder={t('أدخل الجهة المستلمة أو القسم المعني...', 'Enter recipient entity or division...')}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('الموقّع المخول', 'Authorized Signatory')}
                </label>
                <input
                  type="text"
                  dir="auto"
                  value={signatoryName}
                  onChange={(e) => setSignatoryName(e.target.value)}
                  placeholder={t('اسم أو صفة الموقّع', 'Signatory name or title')}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t('نوع الكتاب / الأمر', 'Document Kind')}
                  </label>
                  <select
                    value={documentKind}
                    onChange={(e) => setDocumentKind(e.target.value as DocumentKind)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {(Object.keys(DOCUMENT_KIND_LABELS) as DocumentKind[]).map((val) => (
                      <option key={val} value={val}>
                        {documentKindLabel(val)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t('وسيلة التسليم', 'Delivery Method')}
                  </label>
                  <select
                    value={deliveryMethod}
                    onChange={(e) => setDeliveryMethod(e.target.value as DeliveryMethod)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                  >
                    {(Object.keys(DELIVERY_METHOD_LABELS) as DeliveryMethod[]).map((k) => (
                      <option key={k} value={k}>
                        {deliveryLabel(k)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </section>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* Section 3: Subject & Folder Classification */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t(
                  '03. الموضوع والأضابير (الموضوعات أو أضابير المنتسبين)',
                  '03. Subject & Folder Filing (Subject or Personnel File)',
                )}
              </h3>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setFolderType('subject')}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    folderType === 'subject'
                      ? 'bg-white dark:bg-slate-900 text-blue-800 dark:text-blue-300 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t('أضابير الموضوعات العامة', 'General Subject Folders')}
                </button>
                <button
                  type="button"
                  onClick={() => setFolderType('personnel')}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    folderType === 'personnel'
                      ? 'bg-white dark:bg-slate-900 text-blue-800 dark:text-blue-300 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t('إضبارة منتسب شخصية', 'Personnel File')}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {t('موضوع الكتاب (م /)', 'Letter Subject')} <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                dir="auto"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={t(
                  'اكتب عنوان الموضوع بالعربي أو الإنجليزي لتسهيل البحث لاحقاً',
                  'Enter subject in Arabic or English (numbers & symbols supported)',
                )}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                required
              />
            </div>

            {folderType === 'personnel' ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-lg border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 p-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t('الاسم الرباعي للمنتسب', 'Employee Full Name')}
                  </label>
                  <input
                    type="text"
                    dir="auto"
                    value={employeeName}
                    onChange={(e) => setEmployeeName(e.target.value)}
                    placeholder={t('اسم المنتسب الكامل', 'Full employee name')}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t('الرقم الوظيفي / رقم الأضبارة', 'Employee ID / File Code')}
                  </label>
                  <input
                    type="text"
                    dir="auto"
                    value={employeeCode}
                    onChange={(e) => setEmployeeCode(e.target.value)}
                    placeholder={t('الرقم الوظيفي', 'e.g. EMP-10492')}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t('رقم الصفحة / التسلسل بالأضبارة', 'Page Sequence in Folder')}
                  </label>
                  <input
                    type="text"
                    dir="auto"
                    value={folderPageNumber}
                    onChange={(e) => setFolderPageNumber(e.target.value)}
                    placeholder={t('تسلسل الصفحة', 'e.g. 47')}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono-num"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t('الأضبارة / التصنيف الموضوعي', 'Folder / Subject Category')}
                  </label>
                  <select
                    value={classification}
                    onChange={(e) => setClassification(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  >
                    <option value="">{t('اختر الأضبارة / التصنيف...', 'Select folder / category...')}</option>
                    {knownClassifications.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t('تسلسل الورقة داخل الأضبارة', 'Folder Page Sequence')}
                  </label>
                  <input
                    type="text"
                    dir="auto"
                    value={folderPageNumber}
                    onChange={(e) => setFolderPageNumber(e.target.value)}
                    placeholder={t('اختياري', 'Optional')}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono-num"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t('كلمات مفتاحية للبحث السريع', 'Search Keywords')}
                  </label>
                  <input
                    type="text"
                    dir="auto"
                    value={keywordsInput}
                    onChange={(e) => setKeywordsInput(e.target.value)}
                    placeholder={t('مفصولة بفاصلة...', 'Comma-separated keywords...')}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {t('خلاصة مضمون الكتاب', 'Content Summary')}
              </label>
              <textarea
                rows={2}
                dir="auto"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder={t('ملخص النقاط الرئيسية في الكتاب...', 'Key points and summary...')}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
          </section>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* Section 4: Margin / Routing Note */}
          <section className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t('04. الهامش والتوجيه الإداري (اختياري)', '04. Administrative Margin / Directive (Optional)')}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {marginTemplates.slice(0, 5).map((tpl) => (
                <button
                  key={tpl}
                  type="button"
                  onClick={() => setInitialMarginText(tpl)}
                  className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-[11px] text-slate-700 dark:text-slate-300 hover:border-blue-500 cursor-pointer"
                >
                  {tpl}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                dir="auto"
                value={initialMarginAuthor}
                onChange={(e) => setInitialMarginAuthor(e.target.value)}
                placeholder={t('المسؤول المهمِّش', 'Signing Officer')}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
              />
              <input
                type="text"
                dir="auto"
                value={initialMarginTarget}
                onChange={(e) => setInitialMarginTarget(e.target.value)}
                placeholder={t('القسم المحال إليه', 'Target Department')}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
              />
              <input
                type="text"
                dir="auto"
                value={initialMarginText}
                onChange={(e) => setInitialMarginText(e.target.value)}
                placeholder={t('نص الهامش الإداري...', 'Margin directive text...')}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
              />
            </div>
          </section>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* Section 5: Workflow, SLA, Linkage & Physical Archive */}
          <section className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t('05. المتابعة والأولوية والربط وموقع الحفظ', '05. Workflow, Priority, Linkage & Physical Shelf')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('درجة الأهمية', 'Priority')}
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                >
                  {(Object.keys(PRIORITY_LABELS) as PriorityLevel[]).map((k) => (
                    <option key={k} value={k}>
                      {priorityLabel(k)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('درجة السرية', 'Security Level')}
                </label>
                <select
                  value={security}
                  onChange={(e) => setSecurity(e.target.value as SecurityLevel)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                >
                  {(Object.keys(SECURITY_LABELS) as SecurityLevel[]).map((k) => (
                    <option key={k} value={k}>
                      {securityLabel(k)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('حالة المعاملة', 'Workflow Status')}
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as WorkflowStatus)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                >
                  {(Object.keys(STATUS_LABELS) as WorkflowStatus[]).map((k) => (
                    <option key={k} value={k}>
                      {statusLabel(k)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('الإجراء المطلوب', 'Required Action')}
                </label>
                <select
                  value={actionRequired}
                  onChange={(e) => setActionRequired(e.target.value as ActionRequired)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                >
                  {(Object.keys(ACTION_LABELS) as ActionRequired[]).map((k) => (
                    <option key={k} value={k}>
                      {actionLabel(k)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('الموعد النهائي للرد', 'Reply Due Date')}
                </label>
                <DateInputField
                  value={dueDate}
                  onChange={setDueDate}
                  ariaLabel={t('الموعد النهائي للرد', 'Reply Due Date')}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 py-2 text-sm font-mono-num"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('ربط بكتاب سابق / إشارة', 'Link Related Letter')}
                </label>
                <select
                  value={linkedRecordId}
                  onChange={(e) => setLinkedRecordId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                >
                  <option value="">{t('بدون ارتباط', 'No Link')}</option>
                  {existingRecords
                    .filter((r) => r.id !== recordId)
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {fmtNum(r.registryNumber)} · {fmtNum(r.documentNumber)} — {r.subject.slice(0, 34)}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('موقع الحفظ الورقي (الدولاب / الرف)', 'Physical Location (Cabinet / Shelf)')}
                </label>
                <input
                  type="text"
                  dir="auto"
                  value={physicalLocation}
                  onChange={(e) => setPhysicalLocation(e.target.value)}
                  placeholder={t('الدولاب / الرف / الصندوق', 'e.g. Cabinet 3 / Shelf B')}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('مدة الحفظ القانونية (سنوات)', 'Legal Retention (Years)')}
                </label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={retentionYears}
                  onChange={(e) => setRetentionYears(e.target.value)}
                  placeholder="10"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono-num"
                />
              </div>
            </div>
          </section>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* Section 6: Digital Attachments */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t(
                  '06. المرفقات الرقمية (PDF / Word / Excel / PowerPoint / صور / نص)',
                  '06. Digital Attachments (PDF / Word / Excel / PowerPoint / Images / Text)',
                )}
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {t(
                  'تُفهرس محتويات العربي والإنجليزي والرموز والأرقام للبحث الفوري',
                  'Arabic, English, numbers & symbols indexed automatically for search',
                )}
              </span>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                void handleFilesSelected(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-xl border-2 border-dashed px-6 py-6 text-center transition-colors cursor-pointer ${
                isDragging
                  ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                  : 'border-slate-300 dark:border-slate-700 hover:border-blue-500 bg-slate-50/70 dark:bg-slate-950/50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => {
                  void handleFilesSelected(e.target.files);
                  e.target.value = '';
                }}
              />
              <Upload className="w-7 h-7 mx-auto text-blue-700 dark:text-blue-400 mb-2" />
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                {isUploading
                  ? t('جارٍ معالجة وفهرسة جميع الملفات...', 'Processing and indexing files...')
                  : t(
                      'اسحب الملفات وأفلتها هنا أو انقر لاختيار أي صيغة من جهازك',
                      'Drag & drop files here, or click to select any format from your computer',
                    )}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {t(
                  'يدعم PDF، Excel (.xlsx, .xls, .csv)، Word (.docx, .doc, .rtf, .odt)، PowerPoint (.pptx)، الصور الممسوحة، والملفات النصية والمضغوطة',
                  'Supports PDF, Excel (.xlsx, .xls, .csv), Word (.docx, .doc, .rtf, .odt), PowerPoint (.pptx), scanned images, text & ZIP',
                )}
              </p>
            </div>

            {attachments.length > 0 && (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
                {attachments.map((att) => (
                  <div key={att.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                    <div className="flex items-center gap-3 min-w-0">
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
                        <p dir="auto" className="font-medium text-slate-900 dark:text-slate-100 truncate">
                          {att.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {att.extension.toUpperCase()} · {fmtBytes(att.size)}
                          {att.extractedText ? ` · ${t('مفهرس نصياً للبحث', 'Full-text indexed')}` : ''}
                          {att.diskRelativePath ? ` · ${t('محفوظ على القرص المحلي', 'Saved to local disk')}` : ''}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleRemoveAttachment(att.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                      title={t('إزالة المرفق', 'Remove attachment')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{t('المسجِّل:', 'Registrar:')}</span>
              <input
                type="text"
                dir="auto"
                value={registeredBy}
                onChange={(e) => setRegisteredBy(e.target.value)}
                placeholder={t('اسم الموظف المسجِّل', 'Archivist / Registrar name')}
                className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs text-slate-800 dark:text-slate-200 w-44"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => void handleCancelModal()}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t('إلغاء', 'Cancel')}
              </button>
              <button
                type="submit"
                disabled={isSaving || isUploading}
                className="px-5 py-2 rounded-lg bg-blue-700 text-white text-sm font-medium hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isSaving
                  ? t('جارٍ الحفظ...', 'Saving...')
                  : editingRecord
                  ? t('حفظ التعديلات', 'Save Changes')
                  : t('حفظ وأرشفة الكتاب', 'Save & Archive')}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
