import { useEffect, useState, type CSSProperties } from 'react'
import { login, listRows, saveRow, deleteRow, loadQuestions, uploadImage, setToken, type Row } from './api'
import { api, isAdmin } from './cloud'
import { CrosswordAdmin } from './Crossword'
import { PathAdmin } from './Path'

const empty = {
  game: 'quiz', difficulty: 'easy', category: 'bible', ru: '', ua: '',
  ru0: '', ru1: '', ru2: '', ru3: '', ua0: '', ua1: '', ua2: '', ua3: '',
  correct: '0', exRu: '', exUa: '', ref: '', image: '',
}
type Form = typeof empty
const box: CSSProperties = { display: 'grid', gap: 10, maxWidth: 600, margin: '0 auto', textAlign: 'left' }
const field: CSSProperties = { width: '100%', padding: 10, borderRadius: 10, border: '1px solid #ccc', font: 'inherit' }

export default function Admin({ onClose }: { onClose: () => void }) {
  const [auth, setAuth] = useState({ email: '', password: '' })
  const [logged, setLogged] = useState(false)
  const [rows, setRows] = useState<Row[]>([])
  const [f, setF] = useState<Form>(empty)
  const [editId, setEditId] = useState<string>()
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setMsg('')
    try { await action() } catch (e) { setMsg((e as Error).message) }
    setBusy(false)
  }
  async function refresh() { setRows(await listRows()); await loadQuestions() }

  // Владельца впускаем по Telegram, без пароля
  useEffect(() => {
    if (isAdmin) run(async () => { setToken((await api('admin')).token); await refresh(); setLogged(true) })
  }, [])

  const input = (key: keyof Form, label: string) => (
    <label>{label}
      <input style={field} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} />
    </label>
  )
  const select = (key: keyof Form, label: string, options: string[][]) => (
    <label>{label}
      <select style={field} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })}>
        {options.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
      </select>
    </label>
  )

  function save() {
    if (Object.entries(f).some(([k, v]) => k !== 'ref' && k !== 'image' && !v.trim())) return setMsg('Заполните все поля')
    run(async () => {
      await saveRow({
        game: f.game as Row['game'],
        data: {
          difficulty: f.difficulty as Row['data']['difficulty'],
          category: f.category as Row['data']['category'],
          question: { ru: f.ru, ua: f.ua },
          options: { ru: [f.ru0, f.ru1, f.ru2, f.ru3], ua: [f.ua0, f.ua1, f.ua2, f.ua3] },
          correctIndex: Number(f.correct),
          explanation: { ru: f.exRu, ua: f.exUa },
          image: f.game === 'puzzles' ? f.image : '',
          bibleReference: f.ref, sourceTitle: '', sourceUrl: '',
        },
      }, editId)
      setF(empty); setEditId(undefined); await refresh(); setMsg('Сохранено')
    })
  }

  function edit({ id, game, data: d }: Row) {
    const [ru0, ru1, ru2, ru3] = d.options.ru
    const [ua0, ua1, ua2, ua3] = d.options.ua
    setEditId(id)
    setF({ game, difficulty: d.difficulty, category: d.category, ru: d.question.ru, ua: d.question.ua,
      ru0, ru1, ru2, ru3, ua0, ua1, ua2, ua3, correct: String(d.correctIndex),
      exRu: d.explanation.ru, exUa: d.explanation.ua, ref: d.bibleReference, image: d.image ?? '' })
    window.scrollTo(0, 0)
  }

  return (
    <section style={box}>
      <button className="text-button" onClick={onClose}>← Назад</button>
      <h2>Админ-панель</h2>
      {msg && <p role="status">{msg}</p>}
      {!logged ? (
        <>
          <input style={field} type="email" placeholder="Email" value={auth.email} onChange={(e) => setAuth({ ...auth, email: e.target.value })} />
          <input style={field} type="password" placeholder="Пароль" value={auth.password} onChange={(e) => setAuth({ ...auth, password: e.target.value })} />
          <button className="primary-button" disabled={busy} onClick={() => run(async () => {
            await login(auth.email, auth.password); await refresh(); setLogged(true)
          })}>Войти</button>
        </>
      ) : (
        <>
          {select('game', 'Игра', [['quiz', 'Викторина'], ['puzzles', 'Головоломки'], ['people', 'Персонажи']])}
          {select('difficulty', 'Сложность', [['easy', 'Лёгкий'], ['medium', 'Средний'], ['hard', 'Сложный']])}
          {select('category', 'Тема', [['god', 'Иегова Бог'], ['bible', 'Библия'], ['jesus', 'Иисус Христос'], ['people', 'Персонажи'], ['events', 'События'], ['geography', 'География'], ['prophecy', 'Пророчества'], ['kingdom', 'Царство'], ['worship', 'Поклонение'], ['qualities', 'Качества'], ['family', 'Семья'], ['christians', 'Христиане']])}
          {f.game === 'puzzles' && (
            <>
              <label>Картинка (необязательно, до 2 МБ)
                <input style={field} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (file) run(async () => {
                    const image = await uploadImage(file)
                    setF((old) => ({ ...old, image }))
                  })
                }} />
              </label>
              {f.image && (
                <div>
                  <img src={f.image} alt="" style={{ maxWidth: '100%', maxHeight: 200 }} />
                  <button onClick={() => setF({ ...f, image: '' })}>Убрать картинку</button>
                </div>
              )}
            </>
          )}
          {input('ru', 'Вопрос (RU)')}
          {input('ua', 'Вопрос (UA)')}
          {([0, 1, 2, 3] as const).map((i) => (
            <div key={i}>{input(`ru${i}`, `Вариант ${i + 1} (RU)`)}{input(`ua${i}`, `Вариант ${i + 1} (UA)`)}</div>
          ))}
          {select('correct', 'Правильный вариант', [['0', '1'], ['1', '2'], ['2', '3'], ['3', '4']])}
          {input('exRu', 'Объяснение (RU)')}
          {input('exUa', 'Объяснение (UA)')}
          {input('ref', 'Стих (необязательно)')}
          <button className="primary-button" disabled={busy} onClick={save}>{editId ? 'Сохранить изменения' : 'Добавить вопрос'}</button>
          {editId && <button className="text-button" onClick={() => { setEditId(undefined); setF(empty) }}>Отменить</button>}
          <PathAdmin />
          <CrosswordAdmin />
          <h2>Добавленные вопросы: {rows.length}</h2>
          {rows.map((r) => (
            <div key={r.id}>
              <p>{r.data.question.ru}</p>
              <button onClick={() => edit(r)}>Изменить</button>{' '}
              <button disabled={busy} onClick={() => window.confirm('Удалить вопрос?') && run(async () => { await deleteRow(r.id); await refresh() })}>Удалить</button>
            </div>
          ))}
        </>
      )}
    </section>
  )
}
