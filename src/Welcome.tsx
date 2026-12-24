import { useState } from 'react'
import type { Language } from './data/games'

export default function Welcome({ language }: { language: Language }) {
  const [show, setShow] = useState(() => {
    try { return !localStorage.getItem('biblequiz_welcome') } catch { return false }
  })
  if (!show) return null
  const ru = language === 'ru'
  const tips = ru
    ? ['🗺️ «Путь» — новая миссия каждый день', '🏁 «Гонка» — соревнуйся с другом', '🔁 «Повторить ошибки» — запоминай лучше']
    : ['🗺️ «Шлях» — нова місія щодня', '🏁 «Перегони» — змагайся з другом', '🔁 «Повторити помилки» — запам’ятовуй краще']
  return (
    <div className="welcome" role="dialog" aria-modal="true">
      <div>
        <h2>{ru ? 'Добро пожаловать! 👋' : 'Ласкаво просимо! 👋'}</h2>
        {tips.map((t) => <p key={t}>{t}</p>)}
        <button className="game-primary-button" onClick={() => { try { localStorage.setItem('biblequiz_welcome', '1') } catch { /* без сохранения */ } setShow(false) }}>
          {ru ? 'Начать' : 'Почати'}
        </button>
      </div>
    </div>
  )
}
