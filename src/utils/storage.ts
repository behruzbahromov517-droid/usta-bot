import type { Conversation, ThemeMode, ThinkingDepth, BotModeId } from '../shared/types';
import { isValidModeId } from '../shared/modes';

const CONVERSATIONS_KEY = 'ustabot_conversations_v1';
const THEME_KEY = 'ustabot_theme';
const PREFS_KEY = 'ustabot_prefs_v1';

export interface UserPrefs {
  thinkingDepth: ThinkingDepth;
  webSearch: boolean;
  defaultModeId: BotModeId;
  customInstruction: string;
}

const DEFAULT_PREFS: UserPrefs = {
  thinkingDepth: 'high',
  webSearch: false,
  defaultModeId: 'general',
  customInstruction: '',
};

export function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(CONVERSATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is Conversation =>
        item &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        Array.isArray(item.messages)
    );
  } catch {
    return [];
  }
}

export function saveConversations(conversations: Conversation[]): void {
  try {
    localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
  } catch {
    // Strip heavy base64 image payloads if storage quota is tight, keeping all text history.
    try {
      const lite = conversations.map((conv) => ({
        ...conv,
        messages: conv.messages.map((msg) => ({
          ...msg,
          attachments: msg.attachments?.map((att) => ({
            id: att.id,
            name: att.name,
            mimeType: att.mimeType,
            data: '',
          })),
        })),
      }));
      localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(lite));
    } catch {
      // Ignore storage write errors in restricted browsing contexts.
    }
  }
}

export function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Default to light mode.
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors.
  }
}

export function loadPrefs(): UserPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw);
    return {
      thinkingDepth: parsed?.thinkingDepth === 'low' ? 'low' : 'high',
      webSearch: parsed?.webSearch === true,
      defaultModeId:
        typeof parsed?.defaultModeId === 'string' && isValidModeId(parsed.defaultModeId)
          ? parsed.defaultModeId
          : 'general',
      customInstruction:
        typeof parsed?.customInstruction === 'string'
          ? parsed.customInstruction.slice(0, 1000)
          : '',
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(prefs: UserPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors.
  }
}
