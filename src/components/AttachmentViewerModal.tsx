import {
  Archive,
  Contrast,
  Download,
  ExternalLink,
  FileText,
  RotateCw,
  Search,
  Table,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import React, {useEffect, useMemo, useState} from 'react';
import {
  type ParsedDocumentPreview,
  type TextEncodingOption,
  parseDocumentForPreview,
} from '../services/documentReader';
import {getAttachmentBlob} from '../services/storageVault';
import type {AttachmentRecord} from '../types/archive';
import {matchesSearchQuery} from '../utils/arabicFormats';
import {useLocale} from '../utils/i18n';

interface AttachmentViewerModalProps {
  attachment: AttachmentRecord | null;
  onClose: () => void;
}

export const AttachmentViewerModal: React.FC<AttachmentViewerModalProps> = ({
  attachment,
  onClose,
}) => {
  const {t, isRtl, fmtNum, fmtBytes, attachmentKindLabel} = useLocale();

  const [blob, setBlob] = useState<Blob | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [preview, setPreview] = useState<ParsedDocumentPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Viewer controls
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [highContrastScan, setHighContrastScan] = useState(false);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [sheetSearch, setSheetSearch] = useState('');
  const [pdfTextMode, setPdfTextMode] = useState(false);
  const [textEncoding, setTextEncoding] = useState<Exclude<TextEncodingOption, 'auto'>>('utf-8');

  useEffect(() => {
    if (!attachment) return;
    let active = true;
    let createdUrl: string | null = null;

    setLoading(true);
    setError('');
    setPreview(null);
    setBlob(null);
    setZoom(1);
    setRotation(0);
    setHighContrastScan(false);
    setActiveSheetIdx(0);
    setSheetSearch('');
    setPdfTextMode(false);
    setTextEncoding('utf-8');

    void (async () => {
      try {
        const fetchedBlob = await getAttachmentBlob(attachment.id, attachment.diskRelativePath);
        if (!active) return;
        if (!fetchedBlob) {
          setError(
            t(
              'تعذر العثور على الملف الأصلي. إذا كان محفوظاً في مجلد محلي على القرص، يرجى إعادة تفعيل إذن المجلد من إعدادات التخزين.',
              'Original file could not be found. If stored in a local disk folder, please re-authorize folder access from Storage Settings.',
            ),
          );
          setLoading(false);
          return;
        }
        createdUrl = URL.createObjectURL(fetchedBlob);
        setBlob(fetchedBlob);
        setBlobUrl(createdUrl);

        const parsed = await parseDocumentForPreview(
          fetchedBlob,
          attachment.extension,
          attachment.mimeType,
          'auto',
        );
        if (active) {
          setPreview(parsed);
          if (parsed.detectedEncoding) {
            setTextEncoding(parsed.detectedEncoding);
          }
        }
      } catch {
        if (active) {
          setError(t('حدث خطأ أثناء تحميل المرفق وقراءته.', 'Failed to load and parse this file.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
      setBlobUrl(null);
    };
  }, [attachment, t]);

  useEffect(() => {
    if (!attachment) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [attachment, onClose]);

  const handleToggleEncoding = async (nextEnc: Exclude<TextEncodingOption, 'auto'>) => {
    setTextEncoding(nextEnc);
    if (blob && attachment) {
      const parsed = await parseDocumentForPreview(
        blob,
        attachment.extension,
        attachment.mimeType,
        nextEnc,
      );
      setPreview(parsed);
    }
  };

  const activeSheet = preview?.sheets?.[activeSheetIdx];
  const filteredSheetRows = useMemo(() => {
    if (!activeSheet) return [];
    if (!sheetSearch.trim()) return activeSheet.rows;
    return activeSheet.rows.filter((row, idx) => {
      if (idx === 0) return true; // Keep header row visible
      return matchesSearchQuery(row, sheetSearch);
    });
  }, [activeSheet, sheetSearch]);

  if (!attachment) return null;

  const handleDownload = () => {
    if (!blobUrl) return;
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = attachment.name;
    a.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-6xl h-[92vh] flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        {/* Viewer Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <h3 dir="auto" className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              {attachment.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {attachmentKindLabel(attachment.kind)} ({attachment.extension.toUpperCase()}) ·{' '}
              {fmtBytes(attachment.size)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {preview?.mode === 'image' && (
              <>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.2).toFixed(1)))}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title={t('تصغير', 'Zoom Out')}
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(3, +(z + 0.2).toFixed(1)))}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title={t('تكبير', 'Zoom In')}
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title={t('تدوير 90 درجة', 'Rotate 90°')}
                >
                  <RotateCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setHighContrastScan((c) => !c)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                    highContrastScan
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                  title={t('تحسين تباين الوثيقة الممسوحة ضوئياً', 'Enhance scanned document contrast')}
                >
                  <Contrast className="w-3.5 h-3.5" />
                  <span>{t('تحسين المسح', 'Enhance Scan')}</span>
                </button>
              </>
            )}

            {preview?.mode === 'pdf' && preview.pdfExtractedPages && preview.pdfExtractedPages.length > 0 && (
              <button
                type="button"
                onClick={() => setPdfTextMode((m) => !m)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                  pdfTextMode
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>
                  {pdfTextMode
                    ? t('العودة لعرض PDF', 'Back to PDF View')
                    : t('قراءة النص المستخرج', 'Read Extracted Text')}
                </span>
              </button>
            )}

            {preview?.mode === 'text' && (
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => void handleToggleEncoding('utf-8')}
                  className={`px-2 py-1 rounded cursor-pointer ${
                    textEncoding === 'utf-8'
                      ? 'bg-white dark:bg-slate-900 font-semibold text-slate-900 dark:text-slate-100'
                      : 'text-slate-500'
                  }`}
                >
                  UTF-8
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggleEncoding('windows-1256')}
                  className={`px-2 py-1 rounded cursor-pointer ${
                    textEncoding === 'windows-1256'
                      ? 'bg-white dark:bg-slate-900 font-semibold text-slate-900 dark:text-slate-100'
                      : 'text-slate-500'
                  }`}
                >
                  {t('عربي Windows-1256', 'Arabic 1256')}
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggleEncoding('windows-1252')}
                  className={`px-2 py-1 rounded cursor-pointer ${
                    textEncoding === 'windows-1252'
                      ? 'bg-white dark:bg-slate-900 font-semibold text-slate-900 dark:text-slate-100'
                      : 'text-slate-500'
                  }`}
                >
                  {t('إنجليزي Windows-1252', 'Latin 1252')}
                </button>
              </div>
            )}

            {blobUrl && (
              <>
                <a
                  href={blobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{t('فتح في تبويب', 'Open Tab')}</span>
                </a>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-medium hover:bg-blue-800 whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t('تنزيل', 'Download')}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label={t('إغلاق المعاينة', 'Close Preview')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Viewer Body */}
        <div className="flex-1 min-h-0 overflow-auto bg-slate-100 dark:bg-slate-950 p-4 flex flex-col">
          {loading ? (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-600 dark:text-slate-400">
              {t('جارٍ قراءة وتحليل الوثيقة...', 'Reading and analyzing document...')}
            </div>
          ) : error ? (
            <div className="m-auto max-w-md rounded-xl border border-red-200 dark:border-red-900 bg-white dark:bg-slate-900 p-6 text-center text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          ) : preview?.mode === 'pdf' && blobUrl ? (
            pdfTextMode && preview.pdfExtractedPages ? (
              <div className="w-full max-w-4xl mx-auto space-y-4">
                {preview.pdfExtractedPages.map((pageText, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-2"
                  >
                    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-2">
                      {t(`صفحة ${fmtNum(idx + 1)}`, `Page ${fmtNum(idx + 1)}`)}
                    </div>
                    <p
                      dir="auto"
                      className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap"
                    >
                      {pageText ||
                        t(
                          'صفحة مصوّرة (ممسوحة ضوئياً بدون طبقة نصية)',
                          'Scanned image page (no embedded text layer)',
                        )}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <iframe
                src={blobUrl}
                title={attachment.name}
                className="w-full flex-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white"
              />
            )
          ) : preview?.mode === 'image' && blobUrl ? (
            <div className="w-full flex-1 overflow-auto flex items-center justify-center">
              <img
                src={blobUrl}
                alt={attachment.name}
                style={{
                  transform: `scale(${zoom}) rotate(${rotation}deg)`,
                  filter: highContrastScan ? 'contrast(1.45) grayscale(1)' : 'none',
                  transition: 'transform 160ms ease',
                }}
                className="max-w-full max-h-full object-contain rounded shadow-md bg-white"
              />
            </div>
          ) : preview?.mode === 'excel' && preview.sheets ? (
            <div className="w-full flex-1 min-h-0 flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              {/* Excel Sheet Tabs & Search Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  <Table className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  {preview.sheets.map((sheet, idx) => (
                    <button
                      key={sheet.name}
                      type="button"
                      onClick={() => {
                        setActiveSheetIdx(idx);
                        setSheetSearch('');
                      }}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                        activeSheetIdx === idx
                          ? 'bg-emerald-700 text-white'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {sheet.name} ({fmtNum(sheet.rows.length)})
                    </button>
                  ))}
                </div>

                <div className="relative w-72">
                  <Search
                    className={`w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                      isRtl ? 'right-2.5' : 'left-2.5'
                    }`}
                  />
                  <input
                    type="text"
                    value={sheetSearch}
                    onChange={(e) => setSheetSearch(e.target.value)}
                    placeholder={t(
                      'بحث عربي / إنجليزي، أرقام ورموز...',
                      'Search AR / EN, numbers & symbols...',
                    )}
                    className={`w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 py-1.5 text-xs text-slate-900 dark:text-slate-100 ${
                      isRtl ? 'pr-8 pl-3' : 'pl-8 pr-3'
                    }`}
                  />
                </div>
              </div>

              {/* Excel Grid */}
              <div className="flex-1 overflow-auto">
                {!activeSheet || filteredSheetRows.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    {t('لا توجد صفوف للعرض في هذه الورقة.', 'No matching rows in this sheet.')}
                  </div>
                ) : (
                  <table className={`w-full border-collapse text-xs ${isRtl ? 'text-right' : 'text-left'}`}>
                    <tbody>
                      {filteredSheetRows.slice(0, 1000).map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className={
                            rIdx === 0
                              ? 'sticky top-0 bg-slate-100 dark:bg-slate-800 font-bold text-slate-900 dark:text-slate-100'
                              : 'border-t border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                          }
                        >
                          <td
                            className={`py-2 px-2.5 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono-num text-[11px] text-slate-400 w-10 text-center ${
                              isRtl ? 'border-l' : 'border-r'
                            }`}
                          >
                            {fmtNum(rIdx + 1)}
                          </td>
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              dir="auto"
                              className={`py-2 px-3 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 whitespace-pre-wrap min-w-[110px] ${
                                isRtl ? 'border-l' : 'border-r'
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          ) : preview?.mode === 'word_html' && preview.html ? (
            <div
              dir="auto"
              className="w-full max-w-4xl mx-auto flex-1 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-slate-900 dark:text-slate-100 text-sm leading-relaxed space-y-3"
              dangerouslySetInnerHTML={{__html: preview.html}}
            />
          ) : preview?.mode === 'powerpoint' && preview.slides ? (
            <div className="w-full max-w-4xl mx-auto space-y-4 overflow-y-auto">
              {preview.slides.map((slide) => (
                <div
                  key={slide.slideNumber}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-2"
                >
                  <div className="text-xs font-bold text-blue-700 dark:text-blue-400">
                    {t(`الشريحة ${fmtNum(slide.slideNumber)}`, `Slide ${fmtNum(slide.slideNumber)}`)}
                  </div>
                  {slide.paragraphs.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      {t('شريحة بدون نصوص', 'Slide has no text')}
                    </p>
                  ) : (
                    <div className="space-y-1.5 text-sm text-slate-800 dark:text-slate-200">
                      {slide.paragraphs.map((p, idx) => (
                        <p key={idx} dir="auto">
                          {p}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : preview?.mode === 'zip' && preview.zipEntries ? (
            <div className="w-full max-w-3xl mx-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                <Archive className="w-4 h-4 text-blue-700" />
                <span>
                  {t(
                    `محتويات الملف المضغوط (${fmtNum(preview.zipEntries.length)} عنصر)`,
                    `Archive Contents (${fmtNum(preview.zipEntries.length)} items)`,
                  )}
                </span>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {preview.zipEntries.map((ent, idx) => (
                  <div key={idx} dir="ltr" className="py-2 font-mono-num text-slate-700 dark:text-slate-300">
                    {ent.isDir ? `📁 ${ent.name}` : `📄 ${ent.name}`}
                  </div>
                ))}
              </div>
            </div>
          ) : preview?.mode === 'text' ? (
            <pre
              dir="auto"
              className="w-full max-w-4xl mx-auto flex-1 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap font-sans leading-relaxed"
            >
              {preview.text || t('ملف نصي فارغ.', 'Empty text file.')}
            </pre>
          ) : (
            <div className="m-auto max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center space-y-3">
              <p className="text-sm text-slate-700 dark:text-slate-300">
                {t(
                  `صيغة الملف (${attachment.extension.toUpperCase()}) محفوظة بأمان في الأرشيف. يمكنك تنزيله وفتحه بالبرنامج المختص على نظام ويندوز.`,
                  `This file (${attachment.extension.toUpperCase()}) is safely stored in the archive. Download it to open with its native Windows application.`,
                )}
              </p>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-medium hover:bg-blue-800 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{t('تنزيل وفتح الملف', 'Download & Open File')}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
