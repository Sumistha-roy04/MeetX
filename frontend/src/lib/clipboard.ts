// Copy a meeting link. Tries the rich clipboard (so it pastes as a clickable link),
// then plain text, then the old textarea trick for iframes without clipboard permission.
export async function copyLink(link: string): Promise<boolean> {
  try {
    if (navigator.clipboard && (window as any).ClipboardItem) {
      const item = new ClipboardItem({
        'text/plain': new Blob([link], { type: 'text/plain' }),
        'text/html': new Blob([`<a href="${link}">${link}</a>`], { type: 'text/html' }),
      });
      await navigator.clipboard.write([item]);
      return true;
    }
  } catch { /* fall through */ }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(link);
      return true;
    }
  } catch { /* fall through */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = link;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
