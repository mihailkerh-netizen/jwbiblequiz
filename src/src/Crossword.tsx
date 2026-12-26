import { useEffect, useRef, useState } from 'react'
import { call, deleteRow, saveRow } from './api'
import { api, online } from './cloud'
import type { Language } from './data/games'

interface Data { title: string; ru: string; ua: string }
interface Item { id: string; data: Data }
interface Word { word: string; clue: string; row: number; col: number; down: boolean; n: number }

const sample: Item = { id: 'sample', data: {
  title: 'Первый кроссворд / Перший кросворд',
  ru: 'АВРААМ - Отец Исаака\nМОИСЕЙ - Вывел израильтян из Египта\nНОЙ - Построил ковчег\nДАВИД - Победил Голиафа\nМАРИЯ - Мать Иисуса\nИОНА - Оказался внутри большой рыбы',
  ua: 'АВРААМ - Батько Ісаака\nМОЙСЕЙ - Вивів ізраїльтян з Єгипту\nНОЙ - Побудував ковчег\nДАВИД - Переміг Голіафа\nМАРІЯ - Мати Ісуса\nЙОНА - Опинився всередині великої риби',
} }

const load = (): Promise<Item[]> => call('/rest/v1/questions?select=*&game=eq.crossword&order=created_at')

// Название вида «1. Творение / Творіння» показываем только на выбранном языке
export function titleFor(title: string, language: Language) {
  const [, num = '', rest = ''] = title.match(/^(\d+\.\s*)?(.*)$/) ?? []
  const [ru, ua] = rest.split(' / ')
  return num + (language === 'ua' && ua ? ua : ru)
}

function parse(text: string) {
  return text.split('\n').filter((l) => l.trim()).map((line) => {
    const m = line.match(/^\s*(.+?)\s*[-–—:]\s+(.+)$/)
    const word = (m?.[1] ?? '').toUpperCase().replace(/Ё/g, 'Е').replace(/[^А-ЯІЇЄҐ]/g, '')
    return { word, clue: m?.[2].trim() ?? '' }
  })
}

// Строит сетку: каждое новое слово должно пересекаться с уже поставленными
function build(entries: { word: string; clue: string }[]) {
  const cells = new Map<string, string>()
  const words: Word[] = []
  const at = (r: number, c: number) => cells.get(`${r},${c}`)

  function score(w: string, row: number, col: number, down: boolean) {
    const dr = down ? 1 : 0, dc = down ? 0 : 1
    if (at(row - dr, col - dc) || at(row + dr * w.length, col + dc * w.length)) return 0
    let crosses = 0
    for (let i = 0; i < w.length; i++) {
      const r = row + dr * i, c = col + dc * i, old = at(r, c)
      if (old) {
        if (old !== w[i] || words.some((x) => x.down === down && (down ? x.col === c && r >= x.row && r < x.row + x.word.length : x.row === r && c >= x.col && c < x.col + x.word.length))) return 0
        crosses++
      } else if (at(r + dc, c + dr) || at(r - dc, c - dr)) return 0
    }
    return crosses
  }

  let queue = [...entries].sort((a, b) => b.word.length - a.word.length)
  let placed = true
  while (queue.length && placed) {
    placed = false
    queue = queue.filter((e) => {
      let best: { row: number; col: number; down: boolean; s: number } | undefined
      if (!words.length) best = { row: 0, col: 0, down: false, s: 1 }
      else for (const [key, letter] of cells) {
        const [r, c] = key.split(',').map(Number)
        for (let i = 0; i < e.word.length; i++) {
          if (e.word[i] !== letter) continue
          for (const down of [true, false]) {
            const row = down ? r - i : r, col = down ? c : c - i
            const s = score(e.word, row, col, down)
            if (s > (best?.s ?? 0)) best = { row, col, down, s }
          }
        }
      }
      if (!best) return true
      const { row, col, down } = best
      words.push({ ...e, row, col, down, n: 0 })
      for (let i = 0; i < e.word.length; i++) cells.set(`${row + (down ? i : 0)},${col + (down ? 0 : i)}`, e.word[i])
      placed = true
      return false
    })
  }

  const minR = Math.min(...words.map((w) => w.row)), minC = Math.min(...words.map((w) => w.col))
  words.forEach((w) => { w.row -= minR; w.col -= minC })
  words.sort((a, b) => a.row - b.row || a.col - b.col)
  let n = 0
  words.forEach((w, i) => {
    const same = words.slice(0, i).find((x) => x.row === w.row && x.col === w.col)
    w.n = same ? same.n : ++n
  })
  const rows = Math.max(...words.map((w) => w.row + (w.down ? w.word.length : 1)))
  const cols = Math.max(...words.map((w) => w.col + (w.down ? 1 : w.word.length)))
  return { words, rows, cols, skipped: queue.map((e) => e.word) }
}

const keys = (w: Word) => [...w.word].map((_, i) => `${w.row + (w.down ? i : 0)},${w.col + (w.down ? 0 : i)}`)

interface Progress { words: number; done: boolean }
function readProgress(id: string): Progress {
  try {
    const saved = JSON.parse(localStorage.getItem(`biblequiz_crossword_${id}`) ?? 'null')
    if (saved) return saved
  } catch { /* пусто */ }
  return { words: 0, done: false }
}

function readLetters(key: string): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(key) ?? '{}') } catch { return {} }
}

export function Board({ item, language, onScore, onDone, onWords, bonus = 20, keep }: { item: Item; language: Language; onScore: (p: number) => void; onDone?: () => void; onWords?: (words: string[]) => void; bonus?: number; keep?: boolean }) {
  const { words, rows, cols } = build(parse(item.data[language]))
  // keep: буквы не пропадают, если выйти из кроссворда и вернуться
  const letters = `biblequiz_crossword_letters_${item.id}_${language}`
  const [value, setValue] = useState<Record<string, string>>(() => keep ? readLetters(letters) : {})
  useEffect(() => {
    if (!keep || !Object.keys(value).length) return
    try { localStorage.setItem(letters, JSON.stringify(value)) } catch { /* без сохранения */ }
  }, [value])
  const [down, setDown] = useState(false)
  const solved = words.filter((w) => keys(w).every((k, i) => value[k] === w.word[i]))
  const complete = words.length > 0 && solved.length === words.length

  useEffect(() => {
    // 5 баллов за слово и бонус за весь кроссворд, каждый раз только однажды
    onWords?.(solved.map((w) => w.word))
    if (complete) onDone?.()
    const old = readProgress(item.id)
    const next = { words: Math.max(old.words, solved.length), done: old.done || complete }
    const points = (next.words - old.words) * 5 + (next.done && !old.done ? bonus : 0)
    if (!points) return
    try { localStorage.setItem(`biblequiz_crossword_${item.id}`, JSON.stringify(next)) } catch { /* без сохранения */ }
    onScore(points)
  }, [solved.length])

  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 2, maxWidth: cols * 40, margin: '16px auto' }}>
        {Array.from({ length: rows * cols }, (_, i) => {
          const k = `${Math.floor(i / cols)},${i % cols}`
          const mine = words.filter((w) => keys(w).includes(k))
          if (!mine.length) return <div key={k} />
          const start = words.find((w) => `${w.row},${w.col}` === k)
          return (
            <div key={k} style={{ position: 'relative', aspectRatio: '1' }}>
              {start && <small style={{ position: 'absolute', top: 0, left: 2, fontSize: 9 }}>{start.n}</small>}
              <input
                id={`c${k}`} aria-label={k} value={value[k] ?? ''}
                style={{ width: '100%', height: '100%', padding: 0, textAlign: 'center', fontWeight: 800, fontSize: 16, border: '1px solid #a69bf2', borderRadius: 4, color: '#242943', background: !value[k] ? '#fff' : value[k] === words.flatMap((w) => keys(w).map((key, i) => [key, w.word[i]])).find(([key]) => key === k)?.[1] ? '#c9f0d8' : '#ffd6d1' }}
                onFocus={(e) => { e.target.select(); if (!mine.some((w) => w.down === down)) setDown(mine[0].down) }}
                onClick={() => { if (mine.length > 1) setDown(!down) }}
                onChange={(e) => {
                  const letter = e.target.value.slice(-1).toUpperCase().replace('Ё', 'Е')
                  setValue({ ...value, [k]: letter })
                  const [r, c] = k.split(',').map(Number)
                  if (letter) document.getElementById(`c${down ? r + 1 : r},${down ? c : c + 1}`)?.focus()
                }}
              />
            </div>
          )
        })}
      </div>
      {complete && <p role="status" className="answer-feedback feedback-correct">{language === 'ru' ? 'Кроссворд решён!' : 'Кросворд розв’язано!'} 🎉</p>}
      {[false, true].map((d) => (
        <div key={String(d)} style={{ textAlign: 'left' }}>
          <h2>{d ? (language === 'ru' ? 'По вертикали' : 'По вертикалі') : (language === 'ru' ? 'По горизонтали' : 'По горизонталі')}</h2>
          {words.filter((w) => w.down === d).map((w) => <p key={w.word}>{w.n}. {w.clue} {solved.includes(w) && '✓'}</p>)}
        </div>
      ))}
    </>
  )
}

interface Times { ms: number | null; elapsed: number | null; top: { name: string; ms: number; me: boolean }[] }

// Кроссворд с секундомером и списком лучших. Время считает сервер с первого открытия
function Solve({ item, language, onScore }: { item: Item; language: Language; onScore: (p: number) => void }) {
  const [wasDone] = useState(() => readProgress(item.id).done)
  const [times, setTimes] = useState<(Times & { at: number }) | null>(null)
  const [now, setNow] = useState(Date.now())
  const [failed, setFailed] = useState(false)
  const words = useRef<string[]>([])
  const timed = online() && item.id !== 'sample'
  const ru = language === 'ru'
  const sec = (ms: number) => `${Math.round(ms / 1000)} ${ru ? 'с' : 'с'}`

  function send(start: boolean) {
    if (!timed) return
    api('cross_time', { cross: item.id, lang: language, words: words.current, start })
      .then((r: Times) => { setTimes({ ...r, at: Date.now() }); setFailed(false) })
      .catch(() => setFailed(true))
  }

  // Уже решённые раньше кроссворды на время не засчитываются
  useEffect(() => { send(!wasDone) }, [])
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <>
      {times && times.ms !== null && <p style={{ textAlign: 'center' }}>⏱ {ru ? 'Твоё время' : 'Твій час'}: <b>{sec(times.ms)}</b></p>}
      {times && times.ms === null && times.elapsed !== null && <p style={{ textAlign: 'center' }}>⏱ <b>{sec(times.elapsed + Math.max(0, now - times.at))}</b></p>}
      <Board item={item} language={language} onScore={onScore} bonus={300} keep onWords={(w) => { words.current = w }} onDone={() => send(false)} />
      <h2>🏆 {ru ? 'Лучшее время' : 'Найкращий час'}</h2>
      {!timed && <p>{item.id === 'sample' ? (ru ? 'Тренировочный кроссворд без рейтинга' : 'Тренувальний кросворд без рейтингу') : (ru ? 'Рейтинг доступен в Telegram' : 'Рейтинг доступний у Telegram')}</p>}
      {failed && <p role="status">{ru ? 'Нет связи с сервером' : 'Немає зв’язку із сервером'}</p>}
      {times?.top.length === 0 && <p>{ru ? 'Пока пусто. Будь первым!' : 'Поки порожньо. Будь першим!'}</p>}
      {times?.top.map((r, i) => (
        <div key={i} style={{ display: 'flex', gap: 12, padding: 14, marginTop: 8, borderRadius: 14, background: r.me ? '#e7e2ff' : '#fff', color: '#242943' }}>
          <b>{i + 1}</b><span style={{ flex: 1, textAlign: 'left' }}>{r.name}</span><b>{sec(r.ms)}</b>
        </div>
      ))}
    </>
  )
}

export default function Crossword({ language, onScore, onClose }: { language: Language; onScore: (p: number) => void; onClose: () => void }) {
  const [items, setItems] = useState<Item[]>([sample])
  const [current, setCurrent] = useState<Item | null>(null)
  useEffect(() => { load().then((r) => setItems([sample, ...r])).catch(console.warn) }, [])
  const ru = language === 'ru'

  return (
    <section style={{ maxWidth: 600, margin: '0 auto' }}>
      <button className="game-back-button" onClick={() => current ? setCurrent(null) : onClose()}>← {ru ? 'Назад' : 'Назад'}</button>
      <div className="section-heading"><h1>{current ? titleFor(current.data.title, language) : ru ? 'Кроссворды' : 'Кросворди'}</h1></div>
      {current ? (
        <Solve key={current.id + language} item={current} language={language} onScore={onScore} />
      ) : (
        <div className="difficulty-list">
          {items.map((item) => {
            const { done } = readProgress(item.id)
            return (
              <button key={item.id} className="difficulty-card difficulty-medium" style={done ? { background: '#e4e4ea', opacity: 0.75 } : undefined} onClick={() => setCurrent(item)}>
                <span className="game-icon">{done ? '✅' : '✏️'}</span>
                <span className="difficulty-content">
                  <strong>{titleFor(item.data.title, language)}</strong>
                  <small>{done ? (ru ? 'Пройден' : 'Пройдено') : (ru ? 'Ещё не пройден' : 'Ще не пройдено')}</small>
                </span>
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}

export function CrosswordAdmin() {
  const blank = { title: '', ru: '', ua: '' }
  const [items, setItems] = useState<Item[]>([])
  const [f, setF] = useState<Data>(blank)
  const [id, setId] = useState<string>()
  const [msg, setMsg] = useState('')
  const refresh = () => load().then(setItems)
  useEffect(() => { refresh().catch((e) => setMsg(e.message)) }, [])
  const style = { width: '100%', padding: 10, font: 'inherit' }

  async function save() {
    if (!f.title.trim()) return setMsg('Введите название')
    for (const lang of ['ru', 'ua'] as const) {
      const list = parse(f[lang])
      const name = lang.toUpperCase()
      if (list.length < 2 || list.some((e) => e.word.length < 2 || !e.clue)) return setMsg(`${name}: минимум 2 строки вида СЛОВО - подсказка`)
      if (new Set(list.map((e) => e.word)).size < list.length) return setMsg(`${name}: есть одинаковые слова`)
      const { skipped } = build(list)
      if (skipped.length) return setMsg(`${name}: не пересекаются слова: ${skipped.join(', ')}. Замените их или добавьте ещё слова`)
    }
    try {
      await saveRow({ game: 'crossword', data: f } as never, id)
      setF(blank); setId(undefined); setMsg('Сохранено'); await refresh()
    } catch (e) { setMsg((e as Error).message) }
  }

  return (
    <>
      <h2>Кроссворды</h2>
      <input style={style} placeholder="Название" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
      {(['ru', 'ua'] as const).map((l) => (
        <textarea key={l} style={style} rows={8} placeholder={`${l.toUpperCase()}: по одному слову в строке\nНОЙ - Построил ковчег`} value={f[l]} onChange={(e) => setF({ ...f, [l]: e.target.value })} />
      ))}
      {msg && <p role="status">{msg}</p>}
      <button className="primary-button" onClick={save}>Сохранить кроссворд</button>
      {items.map((i) => (
        <div key={i.id}>
          {i.data.title}{' '}
          <button onClick={() => { setId(i.id); setF(i.data) }}>Изменить</button>{' '}
          <button onClick={() => window.confirm('Удалить кроссворд?') && deleteRow(i.id).then(refresh).catch((e) => setMsg(e.message))}>Удалить</button>
        </div>
      ))}
    </>
  )
}
