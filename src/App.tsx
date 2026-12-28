import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, FolderArchive, Loader2, Menu, Plus, X } from 'lucide-react';
import { BOT_MODES, getModeById } from './shared/modes';
import type {
  BotModeId,
  ChatMessage,
  Conversation,
  GroundingSource,
  MessageAttachment,
  ThemeMode,
  ThinkingDepth,
} from './shared/types';
import {
  loadConversations,
  loadPrefs,
  loadTheme,
  saveConversations,
  savePrefs,
  saveTheme,
} from './utils/storage';
import { exportConversationAsMarkdown } from './utils/exportChat';
import { downloadSourceZip } from './utils/downloadZip';
import { Sidebar } from './components/Sidebar';
import { EmptyState } from './components/EmptyState';
import { MessageItem } from './components/MessageItem';
import { Composer } from './components/Composer';
import { SettingsModal } from './components/SettingsModal';

function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function buildFallbackTitle(text: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Rasmli suhbat';
  return cleaned.length > 42 ? `${cleaned.slice(0, 42).trim()}…` : cleaned;
}

export default function App() {
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    loadConversations()
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [prefs, setPrefs] = useState(() => loadPrefs());
  const [draftModeId, setDraftModeId] = useState<BotModeId>(() => loadPrefs().defaultModeId);

  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<MessageAttachment[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);

  const [sidebarOpenMobile, setSidebarOpenMobile] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [previewAttachment, setPreviewAttachment] = useState<MessageAttachment | null>(null);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);

  const handleDownloadZip = async () => {
    if (isDownloadingZip) return;
    setIsDownloadingZip(true);
    try {
      await downloadSourceZip();
    } catch {
      // Allow retrying on failure.
    } finally {
      setIsDownloadingZip(false);
    }
  };

  const abortRef = useRef<AbortController | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const userScrolledUpRef = useRef(false);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId]
  );

  const currentModeId: BotModeId = activeConversation?.modeId ?? draftModeId;
  const currentMode = getModeById(currentModeId);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    savePrefs(prefs);
  }, [prefs]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && previewAttachment) {
        setPreviewAttachment(null);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        handleNewChat();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'auto') => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  useEffect(() => {
    if (!userScrolledUpRef.current) {
      scrollToBottom('auto');
    }
  }, [activeConversation?.messages.length, isStreaming, scrollToBottom]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    userScrolledUpRef.current = distanceFromBottom > 120;
  };

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageId(null);
  };

  const handleToggleSpeak = (msg: ChatMessage) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speakingMessageId === msg.id) {
      stopSpeech();
      return;
    }
    stopSpeech();
    const plain = msg.text.replace(/```[\s\S]*?```/g, ' ').replace(/[#*_`>~]/g, '');
    const utterance = new SpeechSynthesisUtterance(plain);
    utterance.rate = 1;
    utterance.onend = () => setSpeakingMessageId(null);
    utterance.onerror = () => setSpeakingMessageId(null);
    setSpeakingMessageId(msg.id);
    window.speechSynthesis.speak(utterance);
  };

  const handleStopStream = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  };

  const handleNewChat = () => {
    handleStopStream();
    stopSpeech();
    setActiveId(null);
    setDraftModeId(prefs.defaultModeId);
    setInput('');
    setAttachments([]);
    setSidebarOpenMobile(false);
    userScrolledUpRef.current = false;
  };

  const handleSelectChat = (id: string) => {
    if (id === activeId) {
      setSidebarOpenMobile(false);
      return;
    }
    handleStopStream();
    stopSpeech();
    setActiveId(id);
    setSidebarOpenMobile(false);
    userScrolledUpRef.current = false;
    requestAnimationFrame(() => scrollToBottom('auto'));
  };

  const handleModeChange = (nextModeId: BotModeId) => {
    if (activeConversation) {
      setConversations((prev) =>
        prev.map((c) => (c.id === activeConversation.id ? { ...c, modeId: nextModeId } : c))
      );
    } else {
      setDraftModeId(nextModeId);
    }
  };

  const requestAutoTitle = async (
    convId: string,
    userMessage: string,
    assistantMessage: string
  ) => {
    try {
      const resp = await fetch('/api/chat/title', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userMessage, assistantMessage }),
      });
      if (!resp.ok) return;
      const data = (await resp.json()) as { title?: string };
      const title = data.title?.trim();
      if (!title) return;
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId && !c.titleGenerated
            ? { ...c, title, titleGenerated: true }
            : c
        )
      );
    } catch {
      // Keep the fallback title silently.
    }
  };

  const streamReply = async (
    convId: string,
    historyForRequest: ChatMessage[],
    modeId: BotModeId,
    assistantMsgId: string,
    shouldAutoTitle: boolean,
    userPromptForTitle: string
  ) => {
    const controller = new AbortController();
    abortRef.current = controller;
    setIsStreaming(true);

    const payloadMessages = historyForRequest.map((m) => ({
      role: m.role,
      text: m.text,
      attachments: m.attachments
        ?.filter((a) => Boolean(a.data))
        .map((a) => ({ mimeType: a.mimeType, data: a.data })),
    }));

    let accumulatedText = '';
    let finalSources: GroundingSource[] = [];
    let streamError: string | undefined;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: payloadMessages,
          modeId,
          thinkingLevel: prefs.thinkingDepth,
          webSearch: prefs.webSearch,
          customInstruction: prefs.customInstruction,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let message = "Javob olishda xatolik yuz berdi. Qayta urinib ko'ring.";
        try {
          const data = (await response.json()) as { error?: string };
          if (data.error) message = data.error;
        } catch {
          // Keep default error message.
        }
        throw new Error(message);
      }

      if (!response.body) {
        throw new Error("Serverdan javob oqimi kelmadi.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n\n');
        buffer = parts.pop() ?? '';

        for (const chunk of parts) {
          const line = chunk.trim();
          if (!line.startsWith('data:')) continue;
          const raw = line.slice(5).trim();
          if (!raw) continue;

          try {
            const event = JSON.parse(raw) as {
              type: string;
              text?: string;
              sources?: GroundingSource[];
              message?: string;
            };

            if (event.type === 'delta' && event.text) {
              accumulatedText += event.text;
              const snapshot = accumulatedText;
              setConversations((prev) =>
                prev.map((c) =>
                  c.id !== convId
                    ? c
                    : {
                        ...c,
                        updatedAt: Date.now(),
                        messages: c.messages.map((m) =>
                          m.id === assistantMsgId ? { ...m, text: snapshot } : m
                        ),
                      }
                )
              );
              if (!userScrolledUpRef.current) {
                scrollToBottom('auto');
              }
            } else if (event.type === 'sources' && Array.isArray(event.sources)) {
              finalSources = event.sources;
              setConversations((prev) =>
                prev.map((c) =>
                  c.id !== convId
                    ? c
                    : {
                        ...c,
                        messages: c.messages.map((m) =>
                          m.id === assistantMsgId ? { ...m, sources: finalSources } : m
                        ),
                      }
                )
              );
            } else if (event.type === 'error' && event.message) {
              streamError = event.message;
            }
          } catch {
            // Ignore malformed SSE lines.
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        streamError =
          err instanceof Error
            ? err.message
            : "Tarmoq xatoligi yuz berdi. Qayta urinib ko'ring.";
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsStreaming(false);

      if (streamError) {
        setConversations((prev) =>
          prev.map((c) =>
            c.id !== convId
              ? c
              : {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId ? { ...m, error: streamError } : m
                  ),
                }
          )
        );
      } else if (shouldAutoTitle && accumulatedText.trim().length > 0) {
        void requestAutoTitle(convId, userPromptForTitle, accumulatedText);
      }
    }
  };

  const handleSend = (overridePrompt?: string) => {
    const text = (overridePrompt ?? input).trim();
    const pendingAttachments = overridePrompt ? [] : attachments;
    if ((!text && pendingAttachments.length === 0) || isStreaming) return;

    stopSpeech();
    userScrolledUpRef.current = false;

    const now = Date.now();
    const userMsg: ChatMessage = {
      id: makeId(),
      role: 'user',
      text,
      createdAt: now,
      attachments: pendingAttachments.length > 0 ? pendingAttachments : undefined,
    };

    const assistantMsgId = makeId();
    const assistantMsg: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      text: '',
      createdAt: now + 1,
      modeId: currentModeId,
      usedWebSearch: prefs.webSearch,
    };

    if (!overridePrompt) {
      setInput('');
      setAttachments([]);
    }

    if (activeConversation) {
      const convId = activeConversation.id;
      const historyForRequest = [...activeConversation.messages, userMsg];
      const shouldAutoTitle =
        !activeConversation.titleGenerated && activeConversation.messages.length === 0;

      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                updatedAt: now,
                messages: [...c.messages, userMsg, assistantMsg],
              }
            : c
        )
      );

      requestAnimationFrame(() => scrollToBottom('smooth'));
      void streamReply(
        convId,
        historyForRequest,
        currentModeId,
        assistantMsgId,
        shouldAutoTitle,
        text || 'Rasm tahlili'
      );
    } else {
      const newConvId = makeId();
      const newConv: Conversation = {
        id: newConvId,
        title: buildFallbackTitle(text),
        createdAt: now,
        updatedAt: now,
        modeId: currentModeId,
        messages: [userMsg, assistantMsg],
      };

      setConversations((prev) => [newConv, ...prev]);
      setActiveId(newConvId);
      requestAnimationFrame(() => scrollToBottom('smooth'));
      void streamReply(
        newConvId,
        [userMsg],
        currentModeId,
        assistantMsgId,
        true,
        text || 'Rasm tahlili'
      );
    }
  };

  const handleRegenerate = () => {
    if (!activeConversation || isStreaming) return;
    const msgs = activeConversation.messages;
    if (msgs.length === 0) return;

    const lastIdx = msgs.length - 1;
    const trimmed =
      msgs[lastIdx].role === 'assistant' ? msgs.slice(0, lastIdx) : msgs;
    if (trimmed.length === 0) return;

    const assistantMsgId = makeId();
    const assistantMsg: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      text: '',
      createdAt: Date.now(),
      modeId: activeConversation.modeId,
      usedWebSearch: prefs.webSearch,
    };

    const lastUserText =
      [...trimmed].reverse().find((m) => m.role === 'user')?.text ?? '';

    userScrolledUpRef.current = false;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              updatedAt: Date.now(),
              messages: [...trimmed, assistantMsg],
            }
          : c
      )
    );

    void streamReply(
      activeConversation.id,
      trimmed,
      activeConversation.modeId,
      assistantMsgId,
      false,
      lastUserText
    );
  };

  const handleDeleteChat = (id: string) => {
    if (id === activeId) {
      handleStopStream();
      setActiveId(null);
    }
    setConversations((prev) => prev.filter((c) => c.id !== id));
  };

  const handleRenameChat = (id: string, title: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title, titleGenerated: true } : c))
    );
  };

  const handleTogglePin = (id: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c))
    );
  };

  const handleClearAll = () => {
    handleStopStream();
    stopSpeech();
    setConversations([]);
    setActiveId(null);
  };

  const messages = activeConversation?.messages ?? [];
  const lastAssistantId = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'assistant') return messages[i].id;
    }
    return null;
  }, [messages]);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#F7F8FA] dark:bg-[#0E1318] text-[#111820] dark:text-[#EDF1F4]">
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        theme={theme}
        isOpenMobile={sidebarOpenMobile}
        onCloseMobile={() => setSidebarOpenMobile(false)}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onRenameChat={handleRenameChat}
        onTogglePin={handleTogglePin}
        onExportChat={exportConversationAsMarkdown}
        onDeleteChat={handleDeleteChat}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div className="flex-1 min-w-0 flex flex-col h-full">
        <header className="h-14 px-3 sm:px-6 border-b border-[#E3E8ED] dark:border-[#1E2731] bg-[#F7F8FA]/95 dark:bg-[#0E1318]/95 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpenMobile(true)}
              aria-label="Suhbatlar ro‘yxatini ochish"
              className="lg:hidden h-9 w-9 rounded-lg flex items-center justify-center text-[#445361] dark:text-[#A4B3C1] hover:bg-[#E8EDF1] dark:hover:bg-[#19222B] shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <h2 className="text-[14.5px] font-semibold text-[#111820] dark:text-[#EDF2F5] truncate">
              {activeConversation ? activeConversation.title : currentMode.name}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeConversation && (
              <>
                <select
                  aria-label="Suhbat rejimi"
                  value={currentModeId}
                  onChange={(e) => handleModeChange(e.target.value as BotModeId)}
                  className="hidden sm:block h-8 px-2.5 rounded-lg bg-white dark:bg-[#161E27] border border-[#DCE3E8] dark:border-[#26313D] text-[12.5px] font-medium text-[#2C3845] dark:text-[#DCE5EC] focus:outline-none focus:border-[#0D7A67] cursor-pointer"
                >
                  {BOT_MODES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => exportConversationAsMarkdown(activeConversation)}
                  title="Suhbatni yuklab olish (.md)"
                  aria-label="Suhbatni yuklab olish"
                  className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-[#556472] dark:text-[#98A7B5] hover:bg-[#E8EDF1] dark:hover:bg-[#19222B] transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => void handleDownloadZip()}
              disabled={isDownloadingZip}
              title="Loyiha kodini ZIP fayl sifatida yuklab olish"
              className="h-8 px-3 rounded-lg bg-white dark:bg-[#161E27] border border-[#DCE3E8] dark:border-[#26313D] hover:border-[#0D7A67] dark:hover:border-[#14B89B] text-[12.5px] font-medium text-[#1D2A36] dark:text-[#E6EDF3] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7A67]"
            >
              {isDownloadingZip ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FolderArchive className="w-3.5 h-3.5 text-[#0D7A67] dark:text-[#2DD4B8]" />
              )}
              <span>{isDownloadingZip ? 'Yuklanmoqda...' : 'Kodni ZIP'}</span>
            </button>

            <button
              type="button"
              onClick={handleNewChat}
              className="lg:hidden h-8 px-2.5 rounded-lg bg-[#0D7A67] dark:bg-[#14B89B] text-white dark:text-[#09201C] text-[12.5px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Yangi</span>
            </button>
          </div>
        </header>

        <main
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto scrollbar-thin"
        >
          {messages.length === 0 ? (
            <div className="min-h-full flex items-center justify-center">
              <EmptyState
                modeId={currentModeId}
                onSelectMode={handleModeChange}
                onPickPrompt={(prompt) => handleSend(prompt)}
              />
            </div>
          ) : (
            <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
              {messages.map((msg, idx) => (
                <MessageItem
                  key={msg.id}
                  message={msg}
                  isStreaming={
                    isStreaming &&
                    idx === messages.length - 1 &&
                    msg.role === 'assistant'
                  }
                  isLastAssistant={msg.id === lastAssistantId}
                  isSpeaking={speakingMessageId === msg.id}
                  onRegenerate={handleRegenerate}
                  onToggleSpeak={handleToggleSpeak}
                  onPreviewImage={setPreviewAttachment}
                />
              ))}
            </div>
          )}
        </main>

        <Composer
          input={input}
          onInputChange={setInput}
          attachments={attachments}
          onAttachmentsChange={setAttachments}
          thinkingDepth={prefs.thinkingDepth}
          onThinkingDepthChange={(thinkingDepth: ThinkingDepth) =>
            setPrefs((prev) => ({ ...prev, thinkingDepth }))
          }
          webSearch={prefs.webSearch}
          onWebSearchChange={(webSearch: boolean) =>
            setPrefs((prev) => ({ ...prev, webSearch }))
          }
          isStreaming={isStreaming}
          onSubmit={() => handleSend()}
          onStop={handleStopStream}
          modeName={currentMode.shortLabel}
        />
      </div>

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        defaultModeId={prefs.defaultModeId}
        customInstruction={prefs.customInstruction}
        conversationCount={conversations.length}
        onSave={({ defaultModeId, customInstruction }) => {
          setPrefs((prev) => ({ ...prev, defaultModeId, customInstruction }));
          if (!activeConversation) {
            setDraftModeId(defaultModeId);
          }
        }}
        onClearAll={handleClearAll}
      />

      {previewAttachment && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Rasmni ko‘rish"
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPreviewAttachment(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewAttachment(null)}
            aria-label="Rasmni yopish"
            className="absolute top-4 right-4 h-10 w-10 rounded-full bg-white/15 text-white hover:bg-white/25 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={
              previewAttachment.previewUrl ||
              `data:${previewAttachment.mimeType};base64,${previewAttachment.data}`
            }
            alt={previewAttachment.name}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88vh] rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
