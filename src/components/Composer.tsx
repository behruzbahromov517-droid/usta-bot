import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from 'react';
import {
  ArrowUp,
  Globe,
  ImagePlus,
  Mic,
  MicOff,
  Square,
  X,
} from 'lucide-react';
import type { MessageAttachment, ThinkingDepth } from '../shared/types';
import { isAcceptedImageFile, processImageAttachment } from '../utils/image';

interface ComposerProps {
  input: string;
  onInputChange: (val: string) => void;
  attachments: MessageAttachment[];
  onAttachmentsChange: (items: MessageAttachment[]) => void;
  thinkingDepth: ThinkingDepth;
  onThinkingDepthChange: (depth: ThinkingDepth) => void;
  webSearch: boolean;
  onWebSearchChange: (enabled: boolean) => void;
  isStreaming: boolean;
  onSubmit: () => void;
  onStop: () => void;
  modeName: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<{
    isFinal: boolean;
    [index: number]: { transcript: string };
  }>;
}

interface SpeechWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
}

const MAX_ATTACHMENTS = 4;

export function Composer({
  input,
  onInputChange,
  attachments,
  onAttachmentsChange,
  thinkingDepth,
  onThinkingDepthChange,
  webSearch,
  onWebSearchChange,
  isStreaming,
  onSubmit,
  onStop,
  modeName,
}: ComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const baseTextRef = useRef<string>('');

  const [isDragging, setIsDragging] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const hasSpeechSupport =
    typeof window !== 'undefined' &&
    Boolean(
      (window as SpeechWindow).SpeechRecognition ||
        (window as SpeechWindow).webkitSpeechRecognition
    );

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const addFiles = async (files: File[]) => {
    const remaining = MAX_ATTACHMENTS - attachments.length;
    if (remaining <= 0) {
      showNotice(`Bir xabarda ko'pi bilan ${MAX_ATTACHMENTS} ta rasm yuborish mumkin.`);
      return;
    }

    const accepted = files.filter(isAcceptedImageFile).slice(0, remaining);
    if (accepted.length === 0) {
      showNotice('Faqat PNG, JPEG, WebP yoki GIF rasmlar qo‘llab-quvvatlanadi.');
      return;
    }

    const added: MessageAttachment[] = [];
    for (const file of accepted) {
      try {
        const processed = await processImageAttachment(file);
        added.push(processed);
      } catch (err) {
        showNotice(
          err instanceof Error ? err.message : 'Rasmni qo‘shishda xatolik yuz berdi.'
        );
      }
    }
    if (added.length > 0) {
      onAttachmentsChange([...attachments, ...added]);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length > 0) {
      void addFiles(files);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer?.files ? Array.from(e.dataTransfer.files) : [];
    if (files.length > 0) {
      void addFiles(files);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items ? Array.from(e.clipboardData.items) : [];
    const imageFiles = items
      .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
      .map((item) => item.getAsFile())
      .filter((f): f is File => Boolean(f));
    if (imageFiles.length > 0) {
      e.preventDefault();
      void addFiles(imageFiles);
    }
  };

  const toggleVoiceInput = () => {
    if (!hasSpeechSupport) {
      showNotice('Bu brauzerda ovozli kiritish qo‘llab-quvvatlanmaydi.');
      return;
    }
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const Ctor =
      (window as SpeechWindow).SpeechRecognition ||
      (window as SpeechWindow).webkitSpeechRecognition;
    if (!Ctor) return;

    const recognition = new Ctor();
    recognition.lang = 'uz-UZ';
    recognition.interimResults = true;
    recognition.continuous = false;
    baseTextRef.current = input.trim();

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i][0]?.transcript ?? '';
      }
      const combined = baseTextRef.current
        ? `${baseTextRef.current} ${transcript.trim()}`
        : transcript.trim();
      onInputChange(combined);
    };

    recognition.onerror = () => {
      setIsListening(false);
      showNotice('Ovozli kiritishda xatolik. Mikrofon ruxsatini tekshiring.');
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!isStreaming && (input.trim().length > 0 || attachments.length > 0)) {
        onSubmit();
      }
    }
  };

  const canSend = input.trim().length > 0 || attachments.length > 0;

  return (
    <div className="w-full max-w-3xl mx-auto px-3 sm:px-6 pb-3 sm:pb-5 pt-2">
      {notice && (
        <div
          role="status"
          className="mb-2 px-3 py-1.5 rounded-lg text-[12.5px] bg-[#1D2733] text-[#F2F6F8] dark:bg-[#24303D] text-center"
        >
          {notice}
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-2xl bg-white dark:bg-[#151C24] border transition-colors duration-150 shadow-xs ${
          isDragging
            ? 'border-[#0D7A67] dark:border-[#14B89B] ring-2 ring-[#0D7A67]/20'
            : 'border-[#D8E0E7] dark:border-[#26313D] focus-within:border-[#0D7A67]/70 dark:focus-within:border-[#14B89B]/70'
        }`}
      >
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 px-3.5 pt-3.5 pb-1">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="relative group rounded-xl overflow-hidden border border-[#DCE3E8] dark:border-[#2A3642]"
              >
                <img
                  src={att.previewUrl || `data:${att.mimeType};base64,${att.data}`}
                  alt={att.name}
                  className="w-16 h-16 object-cover"
                />
                <button
                  type="button"
                  onClick={() =>
                    onAttachmentsChange(attachments.filter((item) => item.id !== att.id))
                  }
                  aria-label={`${att.name} rasmini olib tashlash`}
                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          rows={1}
          placeholder={`Savolingizni yozing (${modeName})...`}
          aria-label="Xabar matni"
          className="w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-[15px] leading-[1.55] text-[#111820] dark:text-[#EDF2F5] placeholder:text-[#7A8896] dark:placeholder:text-[#6D7C8B] focus:outline-none max-h-[180px] scrollbar-thin"
        />

        <div className="flex items-center justify-between gap-2 px-2.5 pb-2.5 pt-1">
          <div className="flex items-center gap-1 min-w-0 overflow-x-auto scrollbar-thin">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              multiple
              onChange={handleFileChange}
              className="hidden"
              tabIndex={-1}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Rasm biriktirish"
              aria-label="Rasm biriktirish"
              className="h-9 w-9 rounded-lg flex items-center justify-center text-[#556472] dark:text-[#96A5B3] hover:text-[#111820] dark:hover:text-white hover:bg-[#F0F3F6] dark:hover:bg-[#1E2731] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7A67]"
            >
              <ImagePlus className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={toggleVoiceInput}
              title={isListening ? 'Tinglashni to‘xtatish' : 'Ovozli kiritish'}
              aria-label={isListening ? 'Tinglashni to‘xtatish' : 'Ovozli kiritish'}
              className={`h-9 w-9 rounded-lg flex items-center justify-center transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7A67] ${
                isListening
                  ? 'bg-[#DC2626]/12 text-[#C81E1E] dark:text-[#F87171]'
                  : 'text-[#556472] dark:text-[#96A5B3] hover:text-[#111820] dark:hover:text-white hover:bg-[#F0F3F6] dark:hover:bg-[#1E2731]'
              }`}
            >
              {isListening ? (
                <MicOff className="w-[18px] h-[18px]" />
              ) : (
                <Mic className="w-[18px] h-[18px]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onWebSearchChange(!webSearch)}
              aria-pressed={webSearch}
              className={`h-9 px-2.5 rounded-lg inline-flex items-center gap-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7A67] ${
                webSearch
                  ? 'bg-[#0D7A67]/12 dark:bg-[#14B89B]/18 text-[#0A6454] dark:text-[#5EEAD4]'
                  : 'text-[#556472] dark:text-[#96A5B3] hover:text-[#111820] dark:hover:text-white hover:bg-[#F0F3F6] dark:hover:bg-[#1E2731]'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span className="hidden xs:inline sm:inline">Veb-qidiruv</span>
            </button>

            <div
              role="group"
              aria-label="Fikrlash chuqurligi"
              className="hidden sm:flex items-center p-0.5 ml-1 rounded-lg bg-[#F1F4F7] dark:bg-[#1C2530]"
            >
              <button
                type="button"
                onClick={() => onThinkingDepthChange('low')}
                className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  thinkingDepth === 'low'
                    ? 'bg-white dark:bg-[#273341] text-[#111820] dark:text-white shadow-2xs'
                    : 'text-[#62717F] dark:text-[#8E9EAD] hover:text-[#111820] dark:hover:text-white'
                }`}
              >
                Tez
              </button>
              <button
                type="button"
                onClick={() => onThinkingDepthChange('high')}
                className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  thinkingDepth === 'high'
                    ? 'bg-white dark:bg-[#273341] text-[#111820] dark:text-white shadow-2xs'
                    : 'text-[#62717F] dark:text-[#8E9EAD] hover:text-[#111820] dark:hover:text-white'
                }`}
              >
                Chuqur
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isStreaming ? (
              <button
                type="button"
                onClick={onStop}
                aria-label="Javobni to‘xtatish"
                className="h-9 px-3.5 rounded-xl bg-[#1C2530] dark:bg-[#EDF1F4] text-white dark:text-[#0E1318] inline-flex items-center gap-1.5 text-[13px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7A67]"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span className="hidden sm:inline">To‘xtatish</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSubmit}
                disabled={!canSend}
                aria-label="Yuborish"
                className={`h-9 w-9 rounded-xl inline-flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7A67] ${
                  canSend
                    ? 'bg-[#0D7A67] dark:bg-[#14B89B] text-white dark:text-[#09201C] hover:bg-[#0A6454] dark:hover:bg-[#2DD4B8] cursor-pointer'
                    : 'bg-[#E9EEF2] dark:bg-[#1F2933] text-[#98A6B3] dark:text-[#576574] cursor-not-allowed'
                }`}
              >
                <ArrowUp className="w-[18px] h-[18px] stroke-[2.25]" />
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="mt-2 text-center text-[11.5px] text-[#738290] dark:text-[#748392]">
        UstaBot xato qilishi mumkin · Muhim ma’lumotlarni qayta tekshirib ko‘ring
      </p>
    </div>
  );
}
