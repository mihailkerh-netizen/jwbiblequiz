import { useState } from 'react'
import { tg, openLink } from './telegram'
import type { Language } from './data/games'

const BOT = import.meta.env.VITE_BOT_NAME?.replace('@', '').trim()

export default function Invite({ language }: { language: Language }) {
  const [copied, setCopied] = useState(false)
  const ru = language === 'ru'

  function invite() {
    const link = BOT ? `https://t.me/${BOT}?startapp` : window.location.origin
    const text = ru ? 'Давай играть в BibleQuiz!' : 'Давай грати в BibleQuiz!'
    const share = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`
    if (tg()?.initData) tg().openTelegramLink(share)
    else if (navigator.share) navigator.share({ text, url: link }).catch(() => {})
    else if (navigator.clipboard) navigator.clipboard.writeText(link).then(() => setCopied(true))
    else openLink(share)
  }

  return (
    <button className="primary-button" style={{ width: '100%', margin: '12px 0', justifyContent: 'center' }} onClick={invite}>
      {copied ? (ru ? '✅ Ссылка скопирована' : '✅ Посилання скопійовано') : ru ? '👥 Пригласить друга' : '👥 Запросити друга'}
    </button>
  )
}
