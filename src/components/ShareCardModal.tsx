import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, Image as ImageIcon, Share2, X } from 'lucide-react';
import { CARD_PALETTES, type CardThemeId, renderShayariCards } from '../lib/cardRenderer';
import { incrementPostShare } from '../lib/firestoreApi';
import { useApp } from '../context/AppContext';
import type { Post } from '../types/app';

interface Props {
  post: Post | null;
  onClose: () => void;
}

export const ShareCardModal: React.FC<Props> = ({ post, onClose }) => {
  const { appConfig, showToast } = useApp();
  const [themeId, setThemeId] = useState<CardThemeId>('royal-midnight');
  const [pages, setPages] = useState<string[]>([]);
  const [activePage, setActivePage] = useState(0);
  const [rendering, setRendering] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!post) return;
    let cancelled = false;
    setRendering(true);
    setActivePage(0);
    renderShayariCards(post, themeId, appConfig.logoUrl)
      .then((imgs) => {
        if (!cancelled) setPages(imgs);
      })
      .finally(() => {
        if (!cancelled) setRendering(false);
      });
    return () => {
      cancelled = true;
    };
  }, [post, themeId, appConfig.logoUrl]);

  if (!post) return null;

  const captionText = [
    post.title ? `✦ ${post.title}` : '',
    post.content,
    '',
    `— ${post.authorName} (@${post.authorUsername})`,
    `लफ़्ज़ों का सफ़र · Lafzon Ka Safar`,
  ]
    .filter((line, idx, arr) => !(line === '' && idx === 0) && (line !== '' || arr[idx - 1] !== ''))
    .join('\n');

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(captionText);
      setCopied(true);
      showToast('Caption copied to clipboard!', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Could not copy automatically. Please select and copy text.', 'error');
    }
  };

  const dataUrlToFile = async (dataUrl: string, filename: string): Promise<File> => {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    return new File([blob], filename, { type: 'image/png' });
  };

  const handleDownloadAll = () => {
    pages.forEach((url, idx) => {
      const a = document.createElement('a');
      a.href = url;
      const suffix = pages.length > 1 ? `_page${idx + 1}` : '';
      a.download = `lafzon_ka_safar_${post.authorUsername}${suffix}.png`;
      a.click();
    });
    incrementPostShare(post.id);
    showToast(
      pages.length > 1 ? `Downloaded ${pages.length} card pages.` : 'Image card downloaded!',
      'success'
    );
  };

  const handleShareAsImage = async () => {
    if (pages.length === 0) return;
    try {
      // Copy caption quietly alongside image sharing
      if (navigator.clipboard) {
        navigator.clipboard.writeText(captionText).catch(() => {});
      }

      const files = await Promise.all(
        pages.map((url, idx) =>
          dataUrlToFile(url, `lafzon_ka_safar_${post.authorUsername}_${idx + 1}.png`)
        )
      );

      if (navigator.share && navigator.canShare && navigator.canShare({ files })) {
        await navigator.share({
          files,
          title: post.title || `${post.authorName} on Lafzon Ka Safar`,
          text: captionText,
        });
        incrementPostShare(post.id);
        showToast('Shared image card & copied caption!', 'success');
      } else {
        handleDownloadAll();
        showToast('Image card downloaded & caption copied for sharing!', 'success');
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        handleDownloadAll();
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061333]/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900 p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <ImageIcon className="w-5 h-5 text-[#0A3EC2] dark:text-blue-400" />
            <div>
              <h3 className="text-base font-bold text-[#0C1B3A] dark:text-white">
                Share as Image Card
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {pages.length > 1
                  ? `Long piece formatted cleanly into ${pages.length} connected pages`
                  : 'Formatted for WhatsApp, Instagram & X'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close share modal"
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Theme Switcher */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {(Object.keys(CARD_PALETTES) as CardThemeId[]).map((id) => (
              <button
                key={id}
                onClick={() => setThemeId(id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                  themeId === id
                    ? 'bg-[#0A3EC2] text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-700'
                }`}
              >
                {CARD_PALETTES[id].label}
              </button>
            ))}
          </div>

          {pages.length > 1 && (
            <div className="flex items-center gap-1.5">
              {pages.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setActivePage(idx)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold tabular-nums ${
                    activePage === idx
                      ? 'bg-[#0A3EC2] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Card Canvas Preview */}
        <div className="mt-4 rounded-2xl bg-slate-100 dark:bg-[#081226] p-3 flex items-center justify-center min-h-[340px]">
          {rendering ? (
            <div className="text-sm text-slate-500 dark:text-slate-400">
              Rendering high-resolution Hindi/English card...
            </div>
          ) : pages[activePage] ? (
            <img
              src={pages[activePage]}
              alt="Shayari Image Card Preview"
              className="max-h-[420px] w-auto rounded-xl shadow-md object-contain"
            />
          ) : null}
        </div>

        {/* Actions */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            onClick={handleShareAsImage}
            disabled={rendering || pages.length === 0}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0A3EC2] text-white text-sm font-semibold hover:bg-[#08329E] transition-colors disabled:opacity-60"
          >
            <Share2 className="w-4 h-4" />
            Copy Caption &amp; Share Image
          </button>

          <button
            onClick={handleDownloadAll}
            disabled={rendering || pages.length === 0}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#0A3EC2] text-[#0A3EC2] dark:text-blue-300 dark:border-blue-500 text-sm font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            {pages.length > 1 ? `Download All (${pages.length})` : 'Download Image'}
          </button>

          <button
            onClick={handleCopyCaption}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied!' : 'Copy Caption Only'}
          </button>
        </div>
      </div>
    </div>
  );
};
