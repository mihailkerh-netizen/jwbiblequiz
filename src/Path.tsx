import { useEffect, useState } from 'react'
import { call, saveRow, uploadImage } from './api'
import { Board } from './Crossword'
import { isAdmin } from './cloud'
import type { Language } from './data/games'

type Text = { ru: string; ua: string }
type List = { ru: string[]; ua: string[] }
type Task =
  | { type: 'choice'; q: Text; o: List; c: number; ex: Text; img?: string }
  | { type: 'order'; q: Text; items: List; ex: Text }
interface Mission { title: Text; ref: string; tasks?: Task[]; cross?: Text; img?: string; imgs?: string[] }
interface Place { n: number; title: Text; img?: string; missions: Mission[] }
interface Row { id: string; data: Place }

const load = (): Promise<Row[]> =>
  call('/rest/v1/questions?select=*&game=eq.path').then((rows: Row[]) => rows.sort((a, b) => a.data.n - b.data.n))

const KEY = 'biblequiz_path'
function readDone(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') } catch { return {} }
}
const shuffle = (length: number) => Array.from({ length }, (_, i) => i).sort(() => Math.random() - 0.5)
const wide = { width: '100%', marginTop: 10 }

// Фото задания: своё, а если его нет, то фото миссии (если их несколько, делим задания поровну)
function photo(mission: Mission, step: number): string | undefined {
  const own = mission.tasks?.[step]
  if (own?.type === 'choice' && own.img) return own.img
  const list = (mission.imgs?.length ? mission.imgs : [mission.img]).filter(Boolean)
  return list[Math.floor((step * list.length) / (mission.tasks?.length || 1))]
}

function TaskView({ task, img, language, next }: { task: Task; img?: string; language: Language; next: () => void }) {
  const [order] = useState(() => shuffle(task.type === 'choice' ? task.o.ru.length : task.items.ru.length))
  const [picked, setPicked] = useState<number[]>([])
  const [wrong, setWrong] = useState(false)
  const choice = task.type === 'choice'
  const list = choice ? task.o[language] : task.items[language]
  const solved = choice ? picked.includes(task.c) : picked.length === list.length

  function tap(i: number) {
    // В «порядке» нажимаем события по очереди: верное следующее имеет номер picked.length
    const ok = choice ? i === task.c : i === picked.length
    setWrong(!ok)
    if (ok) setPicked([...picked, i])
  }

  return (
    <div className="question-card">
      <h1>{task.q[language]}</h1>
      {img && <img src={img} alt="" style={{ width: '100%', borderRadius: 16 }} />}
      <div className="answer-list">
        {order.map((i) => (
          <button key={i} className={`answer-option ${picked.includes(i) ? 'answer-correct' : ''}`} disabled={solved || picked.includes(i)} onClick={() => tap(i)}>
            <span>{!choice && picked.includes(i) ? `${i + 1}. ` : ''}{list[i]}</span>
          </button>
        ))}
      </div>
      {wrong && !solved && <p role="status">{language === 'ru' ? 'Попробуй ещё раз' : 'Спробуй ще раз'}</p>}
      {solved && (
        <>
          <p className="answer-feedback feedback-correct">{task.ex[language]}</p>
          <button className="primary-button" style={wide} onClick={next}>{language === 'ru' ? 'Дальше' : 'Далі'}</button>
        </>
      )}
    </div>
  )
}

export default function Path({ language, onScore, onClose }: { language: Language; onScore: (p: number) => void; onClose: () => void }) {
  const [rows, setRows] = useState<Row[]>([])
  const [done, setDone] = useState(readDone)
  const [open, setOpen] = useState<{ key: string; mission: Mission } | null>(null)
  const [step, setStep] = useState(0)
  useEffect(() => { load().then(setRows).catch(console.warn) }, [])
  const ru = language === 'ru'
  const today = new Date().toDateString()
  // ?test в адресе открывает всё, только на вашем компьютере
  // администратору открыто всё: и миссии, и картинки
  const free = isAdmin || (import.meta.env.DEV && window.location.search.includes('test'))
  const usedToday = Object.values(done).includes(today)

  function finish() {
    if (!open || done[open.key]) return
    const next = { ...done, [open.key]: today }
    setDone(next)
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* без сохранения */ }
    onScore(10)
  }

  if (open) {
    const { mission } = open
    const task = mission.tasks?.[step]
    return (
      <section className="game-screen">
        <button className="game-back-button" onClick={() => setOpen(null)}>← {ru ? 'Назад' : 'Назад'}</button>
        <h2>{mission.title[language]} · {mission.ref}</h2>
        {mission.cross && photo(mission, 0) && <img src={photo(mission, 0)} alt="" style={{ width: '100%', borderRadius: 16 }} />}
        {mission.cross ? (
          <Board key={open.key + language} item={{ id: open.key, data: { title: '', ...mission.cross } }} language={language} onScore={onScore} onDone={finish} />
        ) : task ? (
          <TaskView key={step} task={task} img={photo(mission, step)} language={language} next={() => { if (step + 1 === mission.tasks?.length) finish(); setStep(step + 1) }} />
        ) : (
          <p className="answer-feedback feedback-correct">🎉 {ru ? 'Миссия пройдена!' : 'Місію пройдено!'}</p>
        )}
      </section>
    )
  }

  let previousDone = true
  return (
    <section className="game-screen">
      <button className="game-back-button" onClick={onClose}>← {ru ? 'Назад' : 'Назад'}</button>
      {!rows.length && <p>{ru ? 'Локации скоро появятся' : 'Локації скоро з’являться'}</p>}
      {rows.map(({ data: place }) => {
        const count = place.missions.filter((_, i) => done[`path-${place.n}-${i}`]).length
        return (
          <div key={place.n}>
            <h2>{place.n}. {place.title[language]} — {count}/{place.missions.length}</h2>
            {place.img && (
              <div style={{ position: 'relative' }}>
                <img src={place.img} alt="" style={{ width: '100%', display: 'block' }} />
                <div style={{ position: 'absolute', inset: 0, display: 'flex' }}>
                  {place.missions.map((_, i) => <div key={i} style={{ flex: 1, background: isAdmin || i < count ? 'transparent' : '#d9d6ee' }} />)}
                </div>
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, margin: '16px 0' }}>
              {place.missions.map((mission, i) => {
                const key = `path-${place.n}-${i}`
                const passed = Boolean(done[key])
                const available = free || passed || (previousDone && !usedToday)
                const tomorrow = !available && previousDone
                previousDone = passed
                return (
                  <button key={key} disabled={!available} onClick={() => { setStep(0); setOpen({ key, mission }) }}
                    style={{ width: 64, height: 64, borderRadius: '50%', border: 0, fontSize: 22, color: '#fff', marginLeft: (i % 2 ? 80 : -80), background: passed ? '#4cb982' : available ? '#7662e9' : '#bbb9cc' }}>
                    {passed ? '✓' : tomorrow ? '⏳' : available ? i + 1 : '🔒'}
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </section>
  )
}

export function PathAdmin() {
  const [rows, setRows] = useState<Row[]>([])
  const [id, setId] = useState('')
  const [text, setText] = useState('')
  const [msg, setMsg] = useState('')
  const fail = (e: Error) => setMsg(e.message)
  useEffect(() => { load().then(setRows).catch(fail) }, [])

  async function save() {
    try {
      const data: Place = JSON.parse(text)
      await saveRow({ game: 'path', data } as never, id)
      setRows(await load())
      setMsg('Сохранено')
    } catch (e) { fail(e as Error) }
  }

  return (
    <>
      <h2>Путь</h2>
      {rows.map((r) => (
        <button key={r.id} onClick={() => { setId(r.id); setText(JSON.stringify(r.data, null, 2)); setMsg('') }}>{r.data.n}. {r.data.title.ru}</button>
      ))}
      {id && (
        <>
          <textarea rows={16} style={{ width: '100%' }} value={text} onChange={(e) => setText(e.target.value)} />
          <button className="primary-button" onClick={save}>Сохранить локацию</button>
          <label>Загрузить картинку и получить ссылку
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) uploadImage(file).then((url) => setMsg(url)).catch(fail)
            }} />
          </label>
        </>
      )}
      {msg && <p role="status" style={{ wordBreak: 'break-all' }}>{msg}</p>}
    </>
  )
}
