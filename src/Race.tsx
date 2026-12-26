import { useEffect, useRef, useState } from 'react'
import { api, online } from './cloud'
import { call } from './api'
import { Board, titleFor } from './Crossword'
import { tg } from './telegram'
import type { Language } from './data/games'

interface State {
  code: string; lang: Language; total: number
  item: { id: string; data: { title: string; ru: string; ua: string } }
  players: { name: string; count: number; ms: number | null; me: boolean }[]
}
const BOT = import.meta.env.VITE_BOT_NAME?.replace('@', '').trim()
const field = { width: '100%', padding: 12, marginTop: 8, borderRadius: 12, border: '1px solid #ccc' }

export default function Race({ language, onClose }: { language: Language; onClose: () => void }) {
  const [list, setList] = useState<{ id: string; data: { title: string } }[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [state, setState] = useState<State | null>(null)
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  const words = useRef<string[]>([])
  // В комнате всё на языке создателя игры, чтобы не смешивались два языка
  const ru = (state?.lang ?? language) === 'ru'
  const fail = (e: Error) => setMsg(e.message)
  const join = (value: string) => api('race_join', { code: value }).then((s) => { words.current = []; setState(s); setMsg('') }).catch(fail)

  useEffect(() => {
    if (!online()) return
    call('/rest/v1/questions?select=*&game=eq.crossword').then(setList).catch(fail)
    const invite = tg().initDataUnsafe?.start_param
    if (invite) join(invite)
  }, [])

  // Каждые 2 секунды отправляем свои слова и получаем прогресс соперника
  useEffect(() => {
    if (!state?.code) return
    const timer = setInterval(() => api('race_state', { code: state.code, words: words.current }).then(setState).catch(fail), 2000)
    return () => clearInterval(timer)
  }, [state?.code])

  function invite() {
    const link = `https://t.me/${BOT}?startapp=${state!.code}`
    tg().openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(ru ? 'Кто быстрее решит кроссворд?' : 'Хто швидше розв’яже кросворд?')}`)
  }

  return (
    <section className="game-screen">
      <button className="game-back-button" onClick={onClose}>← {ru ? 'Назад' : 'Назад'}</button>
      <h2>🏁 {ru ? 'Гонка' : 'Перегони'}</h2>
      {msg && <p role="status">{msg}</p>}
      {!online() ? <p>{ru ? 'Гонка доступна в Telegram' : 'Перегони доступні в Telegram'}</p> : !state ? (
        <>
          <p>{ru ? 'Выбери кроссворд и брось вызов:' : 'Обери кросворд і кинь виклик:'}</p>
          {list?.length === 0 && <p>{ru ? 'Кроссвордов пока нет. Добавь кроссворд в админке.' : 'Кросвордів поки немає. Додай кросворд в адмінці.'}</p>}
          {list?.map((c) => (
            <button key={c.id} className="soft-button" style={field} disabled={busy} onClick={() => {
              setBusy(true); setMsg(ru ? 'Создаём игру…' : 'Створюємо гру…')
              api('race_create', { cross: c.id, lang: language }).then((r) => join(r.code)).catch(fail).finally(() => setBusy(false))
            }}>➕ {ru ? 'Создать игру и получить код' : 'Створити гру та отримати код'}: {titleFor(c.data.title, language)}</button>
          ))}
          <input style={field} placeholder={ru ? 'Или введи код друга' : 'Або введи код друга'} value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="primary-button" style={field} onClick={() => join(code)}>{ru ? 'Присоединиться' : 'Приєднатися'}</button>
        </>
      ) : (
        <>
          <p style={{ textAlign: 'center' }}>{ru ? 'Код для друга' : 'Код для друга'}:<br /><b style={{ fontSize: 34, letterSpacing: 4, userSelect: 'all' }}>{state.code}</b></p>
          {BOT && <button className="primary-button" style={field} onClick={invite}>{ru ? 'Пригласить друга' : 'Запросити друга'}</button>}
          {state.players.map((p, i) => (
            <p key={i}>{p.ms !== null ? `${i + 1}. 🏆` : '⏳'} {p.name}{p.me ? (ru ? ' (ты)' : ' (ти)') : ''}: {p.count}/{state.total}{p.ms !== null && ` · ${Math.round(p.ms / 1000)} с`}</p>
          ))}
          <Board key={state.code} item={state.item} language={state.lang} onScore={() => {}} onWords={(w) => { words.current = w }} />
        </>
      )}
    </section>
  )
}
