import type { Conversation } from '../shared/types';
import { getModeById } from '../shared/modes';

function slugifyFilename(title: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/[^a-z0-9а-яёўқғҳ]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'ustabot-suhbat';
}

export function exportConversationAsMarkdown(conv: Conversation): void {
  const mode = getModeById(conv.modeId);
  const dateStr = new Date(conv.updatedAt).toLocaleString('uz-UZ');
  const lines: string[] = [
    `# ${conv.title}`,
    '',
    `Rejim: ${mode.name} · Yangilangan: ${dateStr}`,
    '',
    '---',
    '',
  ];

  for (const msg of conv.messages) {
    const label = msg.role === 'user' ? 'Siz' : 'UstaBot';
    const time = new Date(msg.createdAt).toLocaleTimeString('uz-UZ', {
      hour: '2-digit',
      minute: '2-digit',
    });
    lines.push(`### ${label} · ${time}`);
    lines.push('');
    if (msg.attachments && msg.attachments.length > 0) {
      lines.push(
        `Biriktirilgan rasmlar: ${msg.attachments.map((a) => a.name).join(', ')}`
      );
      lines.push('');
    }
    lines.push(msg.text || (msg.error ? `Xatolik: ${msg.error}` : ''));
    if (msg.sources && msg.sources.length > 0) {
      lines.push('');
      lines.push('Manbalar:');
      for (const s of msg.sources) {
        lines.push(`- [${s.title || s.url}](${s.url})`);
      }
    }
    lines.push('');
    lines.push('---');
    lines.push('');
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${slugifyFilename(conv.title)}.md`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
