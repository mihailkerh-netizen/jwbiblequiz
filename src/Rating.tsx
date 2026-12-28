import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { api, online, save } from './cloud'
import type { Language } from './data/games'

interface Row { name: string; score: number; me: boolean }

export default function Rating({ language }: { language: Language }) {
  const [period, setPeriod] = useState<'week' | 'all'>('week')
  const [rows, setRows] = useState<Row[] | null>(null)
  const [name, setName] = useState('')
  const [msg, setMsg] = useState('')
  const [version, setVersion] = useState(0)
  const [ask, setAsk] = useState(false)
  const [current, setCurrent] = useState('')
  const ru = language === 'ru'
  const fail = () => setMsg(ru ? 'Нет связи с сервером' : 'Немає зв’язку із сервером')

  useEffect(() => {
    if (!online()) return
    let active = true
    setRows(null)
    save()
      .then(() => api('load'))
      // Пока стоит имя по умолчанию («Игрок 1234»), просим выбрать псевдоним
      .then(({ player }) => {
        if (active) {
          const none = !player || /^Игрок( \d{4})?$/.test(player.name)
          setCurrent(none ? '' : player.name)
          setAsk(none)
        }
        return api('top', { progress: period })
      }).then((r) => { if (active) { setRows(r); setMsg('') } }).catch(fail)
    return () => { active = false }
  }, [period, version])

  if (!online()) return <p className="section-description">{ru ? 'Рейтинг доступен в Telegram' : 'Рейтинг доступний у Telegram'}</p>

  const submit = () => {
    if (!name.trim()) return
    api('name', { name }).then(() => { setName(''); setAsk(false); setVersion(version + 1) }).catch(fail)
  }

  return (
    <>
      <div style={{ padding: 14, marginBottom: 12, borderRadius: 16, background: '#fff', color: '#242943' }}>
        {ru ? 'Твой игровой псевдоним' : 'Твій ігровий псевдонім'}: <b>{current || (ru ? 'Игрок' : 'Гравець')}</b>{' '}
        <button className="text-button" onClick={() => setAsk(true)}>✏️ {ru ? 'Изменить' : 'Змінити'}</button>
      </div>
      {ask && createPortal(
        <div className="welcome" role="dialog" aria-modal="true" style={{ padding: 0, background: '#fff' }}>
          <div style={{ width: '100%', boxSizing: 'border-box' }}>
            <h2>🏆 {ru ? 'Придумай псевдоним' : 'Вигадай псевдонім'}</h2>
            <p>{ru ? 'Его увидят все в рейтинге. Не пиши фамилию и телефон.' : 'Його побачать усі в рейтингу. Не пиши прізвище й телефон.'}</p>
            <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} style={{ boxSizing: 'border-box', width: '100%', padding: 14, borderRadius: 12, border: '2px solid #e6e3fa', fontSize: 18 }} />
            <button className="game-primary-button" onClick={submit}>{ru ? 'Сохранить' : 'Зберегти'}</button>
            <button className="game-secondary-button" onClick={() => setAsk(false)}>{ru ? 'Позже' : 'Пізніше'}</button>
            {msg && <p role="status">{msg}</p>}
          </div>
        </div>,
        document.body,
      )}
      <div className="rating-switch">
        <button className={period === 'week' ? 'active' : ''} onClick={() => setPeriod('week')}>{ru ? 'За неделю' : 'За тиждень'}</button>
        <button className={period === 'all' ? 'active' : ''} onClick={() => setPeriod('all')}>{ru ? 'За всё время' : 'За весь час'}</button>
      </div>
      {msg && <p role="status">{msg}</p>}
      {rows?.length === 0 && <p>{ru ? 'Пока пусто. Будь первым!' : 'Поки порожньо. Будь першим!'}</p>}
      {rows?.map((r, i) => (
        <div key={i} style={{ display: 'flex', gap: 12, padding: 14, marginTop: 8, borderRadius: 14, background: r.me ? '#e7e2ff' : '#fff', color: '#242943' }}>
          <b>{i + 1}</b><span style={{ flex: 1, textAlign: 'left' }}>{r.name}</span><b>{r.score}</b>
        </div>
      ))}
    </>
  )
}
