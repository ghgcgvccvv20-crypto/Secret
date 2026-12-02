import { useEffect, useState } from 'react';
import {
  Download,
  FileText,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { formatFileSize } from '../shared/chatLogic';
import type { MessageAttachment } from '../shared/types';

interface FileViewerModalProps {
  attachment: (MessageAttachment & { caption?: string }) | null;
  onClose: () => void;
}

export function FileViewerModal({ attachment, onClose }: FileViewerModalProps) {
  const [zoom, setZoom] = useState(1);
  const [textContent, setTextContent] = useState<string | null>(null);

  useEffect(() => {
    setZoom(1);
    setTextContent(null);
    if (!attachment) return;

    const isTextLike =
      attachment.mimeType.startsWith('text/') ||
      attachment.mimeType === 'application/json' ||
      /\.(txt|md|json|csv|ts|tsx|js|py|log)$/i.test(attachment.name);

    if (isTextLike && attachment.url !== '#') {
      fetch(attachment.url)
        .then((r) => r.text())
        .then((txt) => setTextContent(txt.slice(0, 50_000)))
        .catch(() => setTextContent(null));
    }
  }, [attachment]);

  if (!attachment) return null;

  const isImage =
    attachment.kind === 'image' || attachment.mimeType.startsWith('image/');
  const isPdf = attachment.mimeType === 'application/pdf' || /\.pdf$/i.test(attachment.name);
  const isVideo = attachment.mimeType.startsWith('video/');
  const isAudio = attachment.mimeType.startsWith('audio/');
  const downloadHref =
    attachment.url === '#'
      ? undefined
      : attachment.url.includes('/api/files/')
        ? `${attachment.url}?download=1`
        : attachment.url;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Просмотр файла ${attachment.name}`}
      className="fixed inset-0 z-50 flex flex-col bg-black/90 text-white backdrop-blur-sm"
    >
      {/* Top Toolbar */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 px-4">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{attachment.name}</div>
          <div className="font-mono text-[11px] text-slate-400 tabular-nums">
            {formatFileSize(attachment.size)}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isImage && (
            <>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
                aria-label="Уменьшить"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))}
                aria-label="Увеличить"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </>
          )}
          {downloadHref && (
            <a
              href={downloadHref}
              download={attachment.name}
              aria-label="Скачать файл"
              className="flex h-9 items-center gap-1.5 rounded-full bg-[#2AABEE] px-3.5 text-xs font-semibold text-white hover:bg-[#1D93D2]"
            >
              <Download className="h-4 w-4" />
              <span>Скачать</span>
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть просмотр файла"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>

      {/* Viewer Canvas */}
      <div className="flex flex-1 items-center justify-center overflow-auto p-4">
        {isImage ? (
          <img
            src={attachment.url}
            alt={attachment.caption || attachment.name}
            referrerPolicy="no-referrer"
            style={{ transform: `scale(${zoom})` }}
            className="max-h-[82vh] max-w-full rounded-xl object-contain transition-transform duration-150"
          />
        ) : isVideo && attachment.url !== '#' ? (
          <video
            src={attachment.url}
            controls
            autoPlay
            className="max-h-[80vh] max-w-full rounded-xl bg-black"
          />
        ) : isAudio && attachment.url !== '#' ? (
          <div className="w-full max-w-md rounded-2xl bg-[#17212B] p-6 text-center">
            <FileText className="mx-auto mb-3 h-10 w-10 text-[#4EA4F6]" />
            <div className="mb-4 text-sm font-semibold">{attachment.name}</div>
            <audio src={attachment.url} controls autoPlay className="w-full" />
          </div>
        ) : isPdf && attachment.url !== '#' ? (
          <iframe
            src={attachment.url}
            title={attachment.name}
            className="h-[82vh] w-full max-w-5xl rounded-xl bg-white"
          />
        ) : textContent !== null ? (
          <pre className="tg-scroll max-h-[80vh] w-full max-w-4xl overflow-auto rounded-2xl border border-white/10 bg-[#17212B] p-5 font-mono text-xs leading-relaxed text-slate-100">
            {textContent}
          </pre>
        ) : (
          <div className="max-w-sm rounded-2xl border border-white/10 bg-[#17212B] p-6 text-center">
            <FileText className="mx-auto mb-3 h-10 w-10 text-[#4EA4F6]" />
            <div className="text-sm font-semibold">{attachment.name}</div>
            <div className="mt-1 font-mono text-xs text-slate-400 tabular-nums">
              {formatFileSize(attachment.size)}
            </div>
            {downloadHref ? (
              <a
                href={downloadHref}
                download={attachment.name}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#2AABEE] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D93D2]"
              >
                <Download className="h-4 w-4" />
                <span>Скачать файл</span>
              </a>
            ) : (
              <p className="mt-3 text-xs text-slate-400">
                Демонстрационный документ (предпросмотр недоступен)
              </p>
            )}
          </div>
        )}
      </div>

      {attachment.caption && (
        <div className="pb-4 text-center text-sm text-white/90">
          {attachment.caption}
        </div>
      )}
    </div>
  );
}
