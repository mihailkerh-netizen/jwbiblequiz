import { useEffect, useRef, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { online } from './cloud'
import { tg } from './telegram'
import type { Language } from './data/games'
import './Alias.css'

interface Room {
  code: string; seconds: number; rounds: number; levels: number; owner: boolean
  status: 'lobby' | 'playing' | 'finished'; turn: number; round: number
  active: number | null; running: boolean; left: number; end?: number
  word: { id: number; ru: string; ua: string; level: number } | null
  teams: { num: number; name: string; taken: boolean; me: boolean; score: number; guessed: number }[]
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
  // Конец хода считаем от остатка с сервера, часы телефона не важны
  return { ...body, end: Date.now() + body.left }
}

export default function Alias({ language, onClose }: { language: Language; onClose: () => void }) {
  const t = (ru: string, ua: string) => (language === 'ru' ? ru : ua)
  const [room, setRoom] = useState<Room | null>(null)
  // Запоздавший ответ сервера не должен возвращать уже сыгранное слово
  const seen = useRef({ key: '', ids: new Set<number>() })
  const apply = (next: Room) => {
    const key = `${next.code}:${next.status}:${next.turn}`
    if (seen.current.key !== key) {
      const [code, status, turn] = seen.current.key.split(':')
      if (code === next.code && status === 'playing' && next.status === 'playing' && next.turn < Number(turn)) return
      seen.current = { key, ids: new Set() }
    }
    const { ids } = seen.current
    const last = [...ids].at(-1)
    if (next.status === 'playing' && last !== undefined && (!next.running || (next.word && next.word.id !== last && ids.has(next.word.id)))) return
    if (next.word) ids.add(next.word.id)
    setRoom(next)
  }
  const [screen, setScreen] = useState<'menu' | 'create'>('menu')
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [sure, setSure] = useState(false)
  const [names, setNames] = useState(() => [1, 2].map((n) => `${t('Команда', 'Команда')} ${n}`))
  const [seconds, setSeconds] = useState(60)
  const [rounds, setRounds] = useState(3)
  const [levels, setLevels] = useState(1)

  const [now, setNow] = useState(Date.now)
  const left = room?.running ? Math.max(0, Math.ceil(((room.end ?? 0) - now) / 1000)) : 0
  useEffect(() => {
    if (!room?.running) return
    const timer = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(timer)
  }, [room?.running])
  useEffect(() => {
    if (room?.running && left === 0) api('state', { code: room.code }).then(apply).catch(() => {})
  }, [left === 0])

  const run = (action: string, extra: object = {}) => {
    setBusy(true); setMsg('')
    api(action, extra).then(apply).catch((e: Error) => setMsg(e.message)).finally(() => setBusy(false))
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
    localStorage.setItem('alias_room', room.code)
    const refresh = () => { api('state', { code: room.code }).then(apply).catch((e: Error) => setMsg(e.message)) }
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
  const active = room?.teams.find((x) => x.num === room.active)
  const myTurn = Boolean(active?.me)
  const act = (action: string) => run(action, { code: room!.code, turn: room!.turn, word: room!.word?.id })
  const table = room ? [...room.teams].sort((a, b) => b.score - a.score || b.guessed - a.guessed) : []
  const scores = table.map((x) => (
    <p key={x.num}>{room!.status === 'finished' ? `${table.findIndex((y) => y.score === x.score) + 1} ${t('место', 'місце')}: ` : ''}{x.name}{x.me ? ' ✅' : ''} — <b>{x.score}</b> · {t('угадано', 'вгадано')}: {x.guessed}</p>
  ))
  const leave = () => { seen.current = { key: '', ids: new Set() }; sessionStorage.removeItem('alias_room'); setRoom(null); setScreen('menu'); setMsg('') }

  return (
    <section className="game-screen alias">
      <button className="game-back-button" onClick={room ? leave : screen === 'create' ? () => setScreen('menu') : onClose}>← Назад</button>
      <h2>🗣️ {t('Библейский Алиас', 'Біблійний Аліас')}</h2>
      {msg && <p role="status">{msg}</p>}
      {!online() ? <p>{t('Режим доступен в Telegram', 'Режим доступний у Telegram')}</p> : room && room.status === 'playing' ? (
        <>
          <p>{t('Круг', 'Коло')} {room.round}/{room.rounds} · {t('Играет', 'Грає')}: <b>{active?.name}</b></p>
          {room.running && <p className="alias-code">⏱ {left}</p>}
          {myTurn && !room.running && <button className="primary-button" disabled={busy} onClick={() => act('begin')}>{t('Начать ход', 'Почати хід')}</button>}
          {!myTurn && !room.running && <p>{t('Ждём, пока команда начнёт ход…', 'Чекаємо, поки команда почне хід…')}</p>}
          {room.word && left > 0 && (
            <>
              <p className="alias-word">{room.word[language]}</p>
              <p style={{ textAlign: 'center' }}>+{room.word.level}</p>
              <button className="primary-button" disabled={busy} onClick={() => act('guess')}>✅ {t('Угадали', 'Вгадали')}</button>
              <button className="soft-button" disabled={busy} onClick={() => act('skip')}>⏭ {t('Пропустить', 'Пропустити')}</button>
            </>
          )}
          {scores}
          {room.owner && !room.running && <button className="soft-button" disabled={busy} onClick={() => act('pass')}>⏩ {t('Пропустить ход этой команды', 'Пропустити хід цієї команди')}</button>}
          {room.owner && <button className="soft-button" disabled={busy} onClick={() => { if (sure) { setSure(false); act('finish') } else setSure(true) }}>{sure ? t('Точно завершить игру?', 'Точно завершити гру?') : t('Завершить игру', 'Завершити гру')}</button>}
        </>
      ) : room && room.status === 'finished' ? (
        <>
          <p className="alias-word">🏆 {table.filter((x) => x.score === table[0].score).map((x) => x.name).join(', ')}</p>
          {scores}
          {room.owner ? <button className="primary-button" disabled={busy} onClick={() => act('again')}>🔁 {t('Сыграть ещё раз', 'Зіграти ще раз')}</button> : <p>{t('Организатор может начать новую игру', 'Організатор може почати нову гру')}</p>}
        </>
      ) : room ? (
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
          {room.owner ? (
            <button className="primary-button" disabled={busy || room.teams.filter((x) => x.taken).length < 2} onClick={() => run('start', { code: room.code })}>▶️ {t('Начать игру', 'Почати гру')}</button>
          ) : <p>{t('Игру начнёт организатор', 'Гру почне організатор')}</p>}
        </>
      ) : screen === 'menu' ? (
        <>
          <button className="primary-button" onClick={() => setScreen('create')}>{t('Создать комнату', 'Створити кімнату')}</button>
          {localStorage.getItem('alias_room') && <button className="soft-button" disabled={busy} onClick={() => run('state', { code: localStorage.getItem('alias_room') })}>↩️ {t('Вернуться в комнату', 'Повернутися в кімнату')} {localStorage.getItem('alias_room')}</button>}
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
