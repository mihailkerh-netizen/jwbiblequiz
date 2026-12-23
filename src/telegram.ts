export const tg = () => (window as any).Telegram?.WebApp

export function initTelegram(): Promise<void> {
  let finish = () => {}
  const ready = new Promise<void>((resolve) => { finish = resolve })
  setTimeout(() => finish(), 3000)
  const s = document.createElement('script')
  s.src = 'https://telegram.org/js/telegram-web-app.js'
  s.onload = () => { tg()?.ready(); tg()?.expand(); window.dispatchEvent(new Event('tg-ready')); finish() }
  s.onerror = () => finish()
  document.head.appendChild(s)
  return ready
}

export function openLink(url: string) {
  if (tg()?.initData) tg().openLink(url)
  else window.open(url, '_blank', 'noopener,noreferrer')
}
