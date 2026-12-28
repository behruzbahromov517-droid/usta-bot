import { useMemo, useState } from 'react';
import {
  Check,
  Download,
  FolderArchive,
  Loader2,
  Moon,
  Pencil,
  Pin,
  Plus,
  Search,
  Settings,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import type { Conversation, ThemeMode } from '../shared/types';
import { downloadSourceZip } from '../utils/downloadZip';
import { BotAvatar } from './BotAvatar';

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  theme: ThemeMode;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onRenameChat: (id: string, title: string) => void;
  onTogglePin: (id: string) => void;
  onExportChat: (conv: Conversation) => void;
  onDeleteChat: (id: string) => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

interface GroupedConversations {
  label: string;
  items: Conversation[];
}

function groupByDate(list: Conversation[]): GroupedConversations[] {
  const pinned: Conversation[] = [];
  const today: Conversation[] = [];
  const yesterday: Conversation[] = [];
  const week: Conversation[] = [];
  const older: Conversation[] = [];

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const startOfWeek = startOfToday - 7 * 24 * 60 * 60 * 1000;

  const sorted = [...list].sort((a, b) => b.updatedAt - a.updatedAt);

  for (const conv of sorted) {
    if (conv.pinned) {
      pinned.push(conv);
    } else if (conv.updatedAt >= startOfToday) {
      today.push(conv);
    } else if (conv.updatedAt >= startOfYesterday) {
      yesterday.push(conv);
    } else if (conv.updatedAt >= startOfWeek) {
      week.push(conv);
    } else {
      older.push(conv);
    }
  }

  return [
    { label: 'Mahkamlangan', items: pinned },
    { label: 'Bugun', items: today },
    { label: 'Kecha', items: yesterday },
    { label: 'So‘nggi 7 kun', items: week },
    { label: 'Oldingi', items: older },
  ].filter((g) => g.items.length > 0);
}

export function Sidebar({
  conversations,
  activeId,
  theme,
  isOpenMobile,
  onCloseMobile,
  onNewChat,
  onSelectChat,
  onRenameChat,
  onTogglePin,
  onExportChat,
  onDeleteChat,
  onToggleTheme,
  onOpenSettings,
}: SidebarProps) {
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);

  const handleDownloadZip = async () => {
    if (isDownloadingZip) return;
    setIsDownloadingZip(true);
    try {
      await downloadSourceZip();
    } catch {
      // Handled silently; user can retry.
    } finally {
      setIsDownloadingZip(false);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.text.toLowerCase().includes(q))
    );
  }, [conversations, query]);

  const groups = useMemo(() => groupByDate(filtered), [filtered]);

  const startRename = (conv: Conversation) => {
    setEditingId(conv.id);
    setDraftTitle(conv.title);
  };

  const commitRename = (id: string) => {
    const trimmed = draftTitle.trim();
    if (trimmed) {
      onRenameChat(id, trimmed.slice(0, 80));
    }
    setEditingId(null);
  };

  const panelContent = (
    <div className="flex flex-col h-full w-[276px] bg-[#F1F4F6] dark:bg-[#11171D] border-r border-[#DFE5EA] dark:border-[#202A34]">
      <div className="flex items-center justify-between px-4 h-14 shrink-0">
        <button
          type="button"
          onClick={onNewChat}
          className="flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7A67] rounded-lg"
        >
          <BotAvatar size="sm" />
          <span className="font-display font-bold text-[16px] tracking-tight text-[#0F1720] dark:text-[#F2F6F8] whitespace-nowrap">
            UstaBot
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Yon panelni yopish"
          className="lg:hidden h-8 w-8 rounded-lg flex items-center justify-center text-[#556472] dark:text-[#96A5B3] hover:bg-[#E4E9EE] dark:hover:bg-[#1B242D] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-3 pb-2.5 space-y-2 shrink-0">
        <button
          type="button"
          onClick={onNewChat}
          className="w-full h-10 px-3.5 rounded-xl bg-[#0D7A67] dark:bg-[#14B89B] text-white dark:text-[#09201C] hover:bg-[#0A6454] dark:hover:bg-[#2DD4B8] transition-colors inline-flex items-center justify-center gap-2 text-[13.5px] font-semibold cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0D7A67]"
        >
          <Plus className="w-4 h-4 stroke-[2.25]" />
          <span>Yangi suhbat</span>
        </button>

        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#7A8896]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Suhbatlardan qidirish..."
            aria-label="Suhbatlardan qidirish"
            className="w-full h-9 pl-8 pr-3 rounded-lg bg-white dark:bg-[#171F28] border border-[#DDE3E8] dark:border-[#242F3A] text-[13px] text-[#111820] dark:text-[#EDF2F5] placeholder:text-[#7F8E9B] focus:outline-none focus:border-[#0D7A67] dark:focus:border-[#14B89B]"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin px-2.5 pb-3">
        {groups.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <p className="text-[13px] text-[#6B7A88] dark:text-[#808F9E]">
              {query.trim()
                ? 'Hech qanday suhbat topilmadi.'
                : 'Hali saqlangan suhbatlar yo‘q.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4 pt-1">
            {groups.map((group) => (
              <div key={group.label}>
                <p className="px-2.5 mb-1 text-[11.5px] font-medium text-[#6C7A88] dark:text-[#7B8A99]">
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {group.items.map((conv) => {
                    const isActive = conv.id === activeId;
                    const isEditing = editingId === conv.id;

                    if (isEditing) {
                      return (
                        <div
                          key={conv.id}
                          className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-white dark:bg-[#1A232D] border border-[#0D7A67]"
                        >
                          <input
                            autoFocus
                            value={draftTitle}
                            onChange={(e) => setDraftTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitRename(conv.id);
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            onBlur={() => commitRename(conv.id)}
                            className="flex-1 min-w-0 bg-transparent text-[13px] text-[#111820] dark:text-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              commitRename(conv.id);
                            }}
                            aria-label="Nomini saqlash"
                            className="p-1 text-[#0D7A67] dark:text-[#2DD4B8] cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={conv.id}
                        className={`group relative flex items-center rounded-lg transition-colors ${
                          isActive
                            ? 'bg-[#E2EAE8] dark:bg-[#1B2B2A] text-[#0A4D41] dark:text-[#E6F7F3]'
                            : 'text-[#2C3845] dark:text-[#C5D0DA] hover:bg-[#E6EBEE] dark:hover:bg-[#182029]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectChat(conv.id)}
                          className="flex-1 min-w-0 px-2.5 py-2 text-left text-[13.5px] font-medium truncate cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7A67] rounded-lg"
                          title={conv.title}
                        >
                          {conv.title}
                        </button>

                        <div
                          className={`flex items-center gap-0.5 pr-1.5 shrink-0 ${
                            isActive
                              ? 'opacity-100'
                              : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
                          } transition-opacity`}
                        >
                          <button
                            type="button"
                            onClick={() => onTogglePin(conv.id)}
                            title={conv.pinned ? 'Mahkamlashni olish' : 'Yuqoriga mahkamlash'}
                            aria-label={conv.pinned ? 'Mahkamlashni olish' : 'Mahkamlash'}
                            className="p-1 rounded hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
                          >
                            <Pin
                              className={`w-3.5 h-3.5 ${
                                conv.pinned ? 'text-[#0D7A67] dark:text-[#2DD4B8] fill-current' : ''
                              }`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => startRename(conv)}
                            title="Nomini o‘zgartirish"
                            aria-label="Nomini o‘zgartirish"
                            className="p-1 rounded hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onExportChat(conv)}
                            title="Markdown sifatida yuklab olish"
                            aria-label="Yuklab olish"
                            className="p-1 rounded hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteChat(conv.id)}
                            title="O‘chirish"
                            aria-label="Suhbatni o‘chirish"
                            className="p-1 rounded hover:bg-[#DC2626]/15 hover:text-[#B91C1C] dark:hover:text-[#F87171] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="px-3 py-2.5 border-t border-[#DFE5EA] dark:border-[#202A34] flex items-center justify-between gap-1 shrink-0">
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex-1 h-9 px-2.5 rounded-lg inline-flex items-center gap-2 text-[13px] font-medium text-[#445361] dark:text-[#A4B3C1] hover:bg-[#E4E9EE] dark:hover:bg-[#1A232D] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7A67]"
        >
          <Settings className="w-4 h-4 shrink-0" />
          <span>Sozlamalar</span>
        </button>

        <button
          type="button"
          onClick={() => void handleDownloadZip()}
          disabled={isDownloadingZip}
          title="To‘liq kodni ZIP yuklab olish"
          aria-label="To‘liq kodni ZIP yuklab olish"
          className="h-9 w-9 rounded-lg inline-flex items-center justify-center text-[#445361] dark:text-[#A4B3C1] hover:bg-[#E4E9EE] dark:hover:bg-[#1A232D] disabled:opacity-50 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7A67]"
        >
          {isDownloadingZip ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <FolderArchive className="w-4 h-4" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Yorug‘ rejim' : 'Tungi rejim'}
          aria-label={theme === 'dark' ? 'Yorug‘ rejimni yoqish' : 'Tungi rejimni yoqish'}
          className="h-9 w-9 rounded-lg inline-flex items-center justify-center text-[#445361] dark:text-[#A4B3C1] hover:bg-[#E4E9EE] dark:hover:bg-[#1A232D] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7A67]"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block h-full shrink-0">{panelContent}</aside>

      {isOpenMobile && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <button
            type="button"
            aria-label="Menyuni yopish"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/45 cursor-pointer"
          />
          <aside className="relative z-50 h-full shadow-xl">{panelContent}</aside>
        </div>
      )}
    </>
  );
}
