export type BotModeId = 'general' | 'coder' | 'translator' | 'tutor' | 'business';

export type ThinkingDepth = 'low' | 'high';

export type ThemeMode = 'light' | 'dark';

export interface MessageAttachment {
  id: string;
  name: string;
  mimeType: string;
  /** Raw base64 data without data: prefix */
  data: string;
  /** Optional preview data URL for rendering */
  previewUrl?: string;
}

export interface GroundingSource {
  url: string;
  title?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: number;
  attachments?: MessageAttachment[];
  sources?: GroundingSource[];
  modeId?: BotModeId;
  usedWebSearch?: boolean;
  error?: string;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  modeId: BotModeId;
  pinned?: boolean;
  titleGenerated?: boolean;
  messages: ChatMessage[];
}

export interface BotModeConfig {
  id: BotModeId;
  shortLabel: string;
  name: string;
  summary: string;
  systemInstruction: string;
  starters: Array<{
    title: string;
    prompt: string;
  }>;
}
