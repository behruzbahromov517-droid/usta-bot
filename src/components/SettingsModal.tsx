import { useEffect, useState } from 'react';
import { FolderArchive, Loader2, Trash2, X } from 'lucide-react';
import { BOT_MODES } from '../shared/modes';
import type { BotModeId } from '../shared/types';
import { downloadSourceZip } from '../utils/downloadZip';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultModeId: BotModeId;
  customInstruction: string;
  conversationCount: number;
  onSave: (next: { defaultModeId: BotModeId; customInstruction: string }) => void;
  onClearAll: () => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  defaultModeId,
  customInstruction,
  conversationCount,
  onSave,
  onClearAll,
}: SettingsModalProps) {
  const [mode, setMode] = useState<BotModeId>(defaultModeId);
  const [instruction, setInstruction] = useState(customInstruction);
  const [confirmClear, setConfirmClear] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [zipError, setZipError] = useState<string | null>(null);

  const handleZipDownload = async () => {
    if (downloadingZip) return;
    setDownloadingZip(true);
    setZipError(null);
    try {
      await downloadSourceZip();
    } catch (err) {
      setZipError(err instanceof Error ? err.message : 'Yuklab olishda xatolik.');
    } finally {
      setDownloadingZip(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setMode(defaultModeId);
      setInstruction(customInstruction);
      setConfirmClear(false);
    }
  }, [isOpen, defaultModeId, customInstruction]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave({
      defaultModeId: mode,
      customInstruction: instruction.trim().slice(0, 1000),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <button
        type="button"
        aria-label="Oynani yopish"
        onClick={onClose}
        className="fixed inset-0 bg-black/45 cursor-pointer"
      />

      <div className="relative z-10 w-full max-w-lg rounded-2xl bg-white dark:bg-[#151C24] border border-[#DCE3E8] dark:border-[#26313D] shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E6EBF0] dark:border-[#222C36]">
          <h2
            id="settings-title"
            className="text-[17px] font-bold text-[#0F1720] dark:text-[#F2F6F8]"
          >
            Sozlamalar
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="h-8 w-8 rounded-lg flex items-center justify-center text-[#5B6B79] dark:text-[#93A3B2] hover:bg-[#F0F3F6] dark:hover:bg-[#1E2731] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div>
            <label
              htmlFor="default-mode-select"
              className="block text-[13.5px] font-semibold text-[#111820] dark:text-[#EDF2F5] mb-1.5"
            >
              Yangi suhbat uchun asosiy rejim
            </label>
            <select
              id="default-mode-select"
              value={mode}
              onChange={(e) => setMode(e.target.value as BotModeId)}
              className="w-full h-10 px-3 rounded-lg bg-[#F7F9FB] dark:bg-[#1B242E] border border-[#D8E0E7] dark:border-[#2A3642] text-[14px] text-[#111820] dark:text-[#EDF2F5] focus:outline-none focus:border-[#0D7A67]"
            >
              {BOT_MODES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="custom-instruction"
                className="text-[13.5px] font-semibold text-[#111820] dark:text-[#EDF2F5]"
              >
                Shaxsiy ko‘rsatma
              </label>
              <span className="text-[11.5px] text-[#6B7A88] dark:text-[#8493A2] tabular-nums">
                {instruction.length}/1000
              </span>
            </div>
            <textarea
              id="custom-instruction"
              value={instruction}
              onChange={(e) => setInstruction(e.target.value.slice(0, 1000))}
              rows={4}
              placeholder="Masalan: Men talabaman, javoblarni qisqa va aniq misollar bilan yoz..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F9FB] dark:bg-[#1B242E] border border-[#D8E0E7] dark:border-[#2A3642] text-[14px] leading-[1.55] text-[#111820] dark:text-[#EDF2F5] placeholder:text-[#7D8C9A] focus:outline-none focus:border-[#0D7A67] resize-none"
            />
            <p className="mt-1.5 text-[12px] text-[#637280] dark:text-[#8696A5]">
              Bu ko‘rsatma har bir suhbatda botning javob uslubiga qo‘llaniladi.
            </p>
          </div>

          <div className="pt-3 border-t border-[#E6EBF0] dark:border-[#222C36] flex items-center justify-between gap-3">
            <div>
              <p className="text-[13.5px] font-semibold text-[#111820] dark:text-[#EDF2F5]">
                Loyiha manba kodi (ZIP)
              </p>
              <p className="text-[12px] text-[#637280] dark:text-[#8696A5]">
                {zipError ? (
                  <span className="text-[#C81E1E] dark:text-[#F87171]">{zipError}</span>
                ) : (
                  'Barcha fayllar .zip arxivida (maxfiy kalitlarsiz)'
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleZipDownload()}
              disabled={downloadingZip}
              className="h-9 px-3 rounded-lg border border-[#D2DAE2] dark:border-[#2D3A47] text-[#1D2A36] dark:text-[#E2EAF0] hover:bg-[#F0F4F7] dark:hover:bg-[#1E2731] disabled:opacity-50 text-[12.5px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
            >
              {downloadingZip ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FolderArchive className="w-3.5 h-3.5" />
              )}
              <span>{downloadingZip ? 'Tayyorlanmoqda...' : 'ZIP yuklab olish'}</span>
            </button>
          </div>

          <div className="pt-3 border-t border-[#E6EBF0] dark:border-[#222C36] flex items-center justify-between gap-3">
            <div>
              <p className="text-[13.5px] font-semibold text-[#111820] dark:text-[#EDF2F5]">
                Tarixni tozalash
              </p>
              <p className="text-[12px] text-[#637280] dark:text-[#8696A5] tabular-nums">
                Saqlangan suhbatlar: {conversationCount}
              </p>
            </div>

            {!confirmClear ? (
              <button
                type="button"
                disabled={conversationCount === 0}
                onClick={() => setConfirmClear(true)}
                className="h-9 px-3 rounded-lg border border-[#E2C2C2] dark:border-[#532B2B] text-[#A82727] dark:text-[#F4A3A3] hover:bg-[#FDF2F2] dark:hover:bg-[#2B1718] disabled:opacity-40 text-[12.5px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Tozalash</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="h-9 px-3 rounded-lg text-[12.5px] font-medium text-[#556472] dark:text-[#98A7B5] hover:bg-[#EFF3F6] dark:hover:bg-[#1E2731] cursor-pointer"
                >
                  Bekor
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                    onClose();
                  }}
                  className="h-9 px-3 rounded-lg bg-[#C81E1E] text-white text-[12.5px] font-semibold hover:bg-[#A61717] cursor-pointer whitespace-nowrap"
                >
                  Ha, o‘chirish
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 bg-[#F6F8FA] dark:bg-[#121820] border-t border-[#E6EBF0] dark:border-[#222C36] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg text-[13px] font-medium text-[#4A5967] dark:text-[#9EADB9] hover:bg-[#E7ECF0] dark:hover:bg-[#1E2731] cursor-pointer"
          >
            Bekor qilish
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="h-9 px-4 rounded-lg bg-[#0D7A67] dark:bg-[#14B89B] text-white dark:text-[#09201C] text-[13px] font-semibold hover:bg-[#0A6454] dark:hover:bg-[#2DD4B8] cursor-pointer"
          >
            Saqlash
          </button>
        </div>
      </div>
    </div>
  );
}
