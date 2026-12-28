export async function downloadSourceZip(): Promise<void> {
  const response = await fetch('/api/export-zip');
  if (!response.ok) {
    throw new Error('ZIP faylni yuklab olishda xatolik yuz berdi.');
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'ustabot-source.zip';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
