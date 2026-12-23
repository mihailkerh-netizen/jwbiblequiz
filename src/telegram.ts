export const tg = () => (window as any).Telegram?.WebApp

export function initTelegram() {
  const s = document.createElement('script')
  s.src = 'https://telegram.org/js/telegram-web-app.js'
  s.onload = () => { tg()?.ready(); tg()?.expand(); window.dispatchEvent(new Event('tg-ready')) }
  document.head.appendChild(s)
}

export function openLink(url: string) {
  if (tg()?.initData) tg().openLink(url)
  else window.open(url, '_blank', 'noopener,noreferrer')
}
