import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { online } from './cloud'
import { tg } from './telegram'
import type { Language } from './data/games'
import './Alias.css'

interface Room {
  code: string; seconds: number; rounds: number; levels: number; owner: boolean
  teams: { num: number; name: string; taken: boolean; me: boolean }[]
}
const URL_ = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_KEY
const BOT = import.meta.env.VITE_BOT_NAME?.replace('@', '').trim()

async function api(action: string, extra: object = {}): Promise<Room> {
  const res = await fetch(`${URL_}/functions/v1/alias`, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ initData: tg().initData, action, ...extra }),
    signal: AbortSignal.timeout(8000),
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error ?? `Ошибка ${res.status}`)
  return body
}

export default function Alias({ language, onClose }: { language: Language; onClose: () => void }) {
  const t = (ru: string, ua: string) => (language === 'ru' ? ru : ua)
  const [room, setRoom] = useState<Room | null>(null)
  const [screen, setScreen] = useState<'menu' | 'create'>('menu')
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [names, setNames] = useState(() => [1, 2].map((n) => `${t('Команда', 'Команда')} ${n}`))
  const [seconds, setSeconds] = useState(60)
  const [rounds, setRounds] = useState(3)
  const [levels, setLevels] = useState(1)

  const run = (action: string, extra: object = {}) => {
    setBusy(true); setMsg('')
    api(action, extra).then(setRoom).catch((e: Error) => setMsg(e.message)).finally(() => setBusy(false))
  }

  // Переход по приглашению и восстановление комнаты после обновления страницы
  useEffect(() => {
    if (!online()) return
    const invite = tg().initDataUnsafe?.start_param
    const saved = invite?.startsWith('a_') ? invite : sessionStorage.getItem('alias_room')
    if (saved) run('state', { code: saved })
  }, [])

  // Сигнал Realtime + запасной опрос раз в 5 секунд
  useEffect(() => {
    if (!room?.code) return
    sessionStorage.setItem('alias_room', room.code)
    const refresh = () => { api('state', { code: room.code }).then(setRoom).catch((e: Error) => setMsg(e.message)) }
    const client = createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false, storageKey: 'alias-rt' } })
    client.channel(`alias:${room.code}`).on('broadcast', { event: 'ping' }, refresh).subscribe()
    const timer = setInterval(refresh, 5000)
    return () => { clearInterval(timer); client.removeAllChannels() }
  }, [room?.code])

  const link = `https://t.me/${BOT}?startapp=a_${room?.code}`
  const copy = (text: string) => navigator.clipboard.writeText(text)
    .then(() => setMsg(t('Скопировано', 'Скопійовано')))
    .catch(() => setMsg(text))
  const share = () => tg().openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(t('Играем в Библейский Алиас!', 'Граємо в Біблійний Аліас!'))}`)
  const leave = () => { sessionStorage.removeItem('alias_room'); setRoom(null); setScreen('menu'); setMsg('') }

  return (
    <section className="game-screen alias">
      <button className="game-back-button" onClick={room ? leave : screen === 'create' ? () => setScreen('menu') : onClose}>← Назад</button>
      <h2>🗣️ {t('Библейский Алиас', 'Біблійний Аліас')}</h2>
      {msg && <p role="status">{msg}</p>}
      {!online() ? <p>{t('Режим доступен в Telegram', 'Режим доступний у Telegram')}</p> : room ? (
        <>
          <p className="alias-code">{room.code}</p>
          <button className="soft-button" onClick={() => copy(room.code)}>{t('Скопировать код', 'Скопіювати код')}</button>
          {BOT && <button className="soft-button" onClick={() => copy(link)}>{t('Скопировать ссылку', 'Скопіювати посилання')}</button>}
          {BOT && <button className="primary-button" onClick={share}>{t('Отправить в Telegram', 'Надіслати в Telegram')}</button>}
          <p>⏱ {room.seconds} {t('сек', 'сек')} · {t('кругов', 'кіл')}: {room.rounds} · {t('уровней сложности', 'рівнів складності')}: {room.levels}</p>
          <p>{t('Один телефон — одна команда. Выберите свою:', 'Один телефон — одна команда. Оберіть свою:')}</p>
          {room.teams.map((team) => (
            <button key={team.num} className={team.me ? 'primary-button' : 'soft-button'} disabled={busy || (team.taken && !team.me)} onClick={() => run('take', { code: room.code, num: team.num })}>
              {team.name} — {team.me ? t('ваша ✅', 'ваша ✅') : team.taken ? t('занята', 'зайнята') : t('свободна', 'вільна')}
            </button>
          ))}
          <p>{t('Подключено команд', 'Підключено команд')}: {room.teams.filter((x) => x.taken).length}/{room.teams.length}</p>
        </>
      ) : screen === 'menu' ? (
        <>
          <button className="primary-button" onClick={() => setScreen('create')}>{t('Создать комнату', 'Створити кімнату')}</button>
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder={t('Код комнаты', 'Код кімнати')} />
          <button className="soft-button" disabled={busy || !code.trim()} onClick={() => run('state', { code })}>{t('Присоединиться', 'Приєднатися')}</button>
        </>
      ) : (
        <>
          <label>{t('Количество команд', 'Кількість команд')}
            <select value={names.length} onChange={(e) => setNames(Array.from({ length: Number(e.target.value) }, (_, i) => names[i] ?? `Команда ${i + 1}`))}>
              {[2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
          {names.map((name, i) => <input key={i} value={name} maxLength={20} onChange={(e) => setNames(names.map((x, j) => (j === i ? e.target.value : x)))} />)}
          <label>{t('Длительность раунда, сек', 'Тривалість раунду, сек')}
            <select value={seconds} onChange={(e) => setSeconds(Number(e.target.value))}>{[30, 45, 60, 90, 120].map((n) => <option key={n}>{n}</option>)}</select>
          </label>
          <label>{t('Количество кругов', 'Кількість кіл')}
            <select value={rounds} onChange={(e) => setRounds(Number(e.target.value))}>{[1, 2, 3, 4, 5, 7, 10].map((n) => <option key={n}>{n}</option>)}</select>
          </label>
          <label>{t('Сложность слов', 'Складність слів')}
            <select value={levels} onChange={(e) => setLevels(Number(e.target.value))}>
              <option value={1}>{t('Только лёгкие', 'Тільки легкі')}</option>
              <option value={2}>{t('Лёгкие и средние', 'Легкі та середні')}</option>
              <option value={3}>{t('Все три уровня', 'Усі три рівні')}</option>
            </select>
          </label>
          <button className="primary-button" disabled={busy || names.some((n) => !n.trim())} onClick={() => run('create', { names, seconds, rounds, levels })}>{t('Создать комнату', 'Створити кімнату')}</button>
        </>
      )}
    </section>
  )
}
