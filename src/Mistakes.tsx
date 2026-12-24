import { useState } from 'react'
import { games, type GameQuestion, type Language } from './data/games'

const KEY = 'biblequiz_mistakes'

export function readMistakes(): string[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] }
}
function write(ids: string[]) {
  try { localStorage.setItem(KEY, JSON.stringify(ids)) } catch { /* без сохранения */ }
}
export function addMistake(id: string) {
  write([...new Set([...readMistakes(), id])])
}

function find(): GameQuestion[] {
  const all = [...games.quiz, ...games.puzzles, ...games.people]
  return readMistakes().map((id) => all.find((q) => q.id === id)).filter((q): q is GameQuestion => Boolean(q))
}
const mix = (q?: GameQuestion) => (q ? q.options.ru.map((_, i) => i).sort(() => Math.random() - 0.5) : [])

export default function Mistakes({ language, onClose }: { language: Language; onClose: () => void }) {
  const [queue, setQueue] = useState(find)
  const [order, setOrder] = useState(() => mix(queue[0]))
  const [picked, setPicked] = useState<number | null>(null)
  const q = queue[0]
  const ru = language === 'ru'
  const right = picked === q?.correctIndex

  function next() {
    // Неверный ответ возвращается в конец очереди
    const rest = right ? queue.slice(1) : [...queue.slice(1), q]
    setQueue(rest); setOrder(mix(rest[0])); setPicked(null)
  }

  return (
    <section className="game-screen">
      <button className="game-back-button" onClick={onClose}>← {ru ? 'Назад' : 'Назад'}</button>
      <h2>🔁 {ru ? 'Повторить ошибки' : 'Повторити помилки'}</h2>
      {!q ? <p className="answer-feedback feedback-correct">🎉 {ru ? 'Ошибок для повторения нет!' : 'Помилок для повторення немає!'}</p> : (
        <div className="question-card">
          <p className="game-eyebrow">{ru ? 'Осталось' : 'Залишилося'}: {queue.length}</p>
          <h1>{q.question[language]}</h1>
          <div className="answer-list">
            {order.map((i) => (
              <button key={i} disabled={picked !== null} onClick={() => { setPicked(i); if (i === q.correctIndex) write(readMistakes().filter((id) => id !== q.id)) }}
                className={`answer-option ${picked === null ? '' : i === q.correctIndex ? 'answer-correct' : i === picked ? 'answer-wrong' : ''}`}>
                <span>{q.options[language][i]}</span>
              </button>
            ))}
          </div>
          {picked !== null && (
            <>
              <p className={`answer-feedback ${right ? 'feedback-correct' : 'feedback-wrong'}`}>{q.explanation[language]} {q.bibleReference}</p>
              <button className="game-primary-button" onClick={next}>{ru ? 'Дальше' : 'Далі'}</button>
            </>
          )}
        </div>
      )}
    </section>
  )
}
