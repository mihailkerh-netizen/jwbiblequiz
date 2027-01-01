import { games, type GameQuestion, type GameType } from './data/games'

const URL_ = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_KEY
let token = ''
export const setToken = (value: string) => { token = value }

export interface Row { id: string; game: GameType; data: Omit<GameQuestion, 'id'> & { image?: string } }

export async function call(path: string, method = 'GET', body?: unknown) {
  if (!URL_ || !KEY) throw new Error('Supabase не настроен (.env.local)')
  const res = await fetch(URL_ + path, {
    method,
    headers: {
      apikey: KEY,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) throw new Error(`Ошибка ${res.status}: ${await res.text()}`)
  return res.json()
}

export async function login(email: string, password: string) {
  token = ''
  token = (await call('/auth/v1/token?grant_type=password', 'POST', { email, password })).access_token
}

// Supabase отдаёт не больше 1000 строк за раз, поэтому читаем порциями
export async function listRows(): Promise<Row[]> {
  const rows: Row[] = []
  for (;;) {
    const part: Row[] = await call(`/rest/v1/questions?select=*&game=in.(quiz,puzzles,people)&order=created_at.desc,id&limit=1000&offset=${rows.length}`)
    if (!part.length) return rows
    rows.push(...part)
  }
}

export async function saveRow(row: Omit<Row, 'id'>, id?: string) {
  await call('/rest/v1/questions' + (id ? `?id=eq.${id}` : ''), id ? 'PATCH' : 'POST', row)
}

export async function deleteRow(id: string) {
  const deleted = await call(`/rest/v1/questions?id=eq.${id}`, 'DELETE')
  if (!deleted.length) throw new Error('Нет прав на удаление')
}

export async function uploadImage(file: File): Promise<string> {
  const name = `${crypto.randomUUID()}.${file.type.split('/')[1]}`
  const res = await fetch(`${URL_}/storage/v1/object/puzzles/${name}`, {
    method: 'POST',
    headers: { apikey: KEY, Authorization: `Bearer ${token}`, 'Content-Type': file.type },
    body: file,
  })
  if (!res.ok) throw new Error(`Картинка не загрузилась: ${await res.text()}`)
  return `${URL_}/storage/v1/object/public/puzzles/${name}`
}

const builtIn = { quiz: [...games.quiz], puzzles: [...games.puzzles], people: [...games.people] }

export async function loadQuestions() {
  const rows = await listRows()
  const from = (...types: GameType[]) => rows.filter((r) => types.includes(r.game)).map((r) => ({ ...r.data, id: r.id }))
  // Раздела «Библейские персонажи» больше нет: его вопросы идут в викторину
  games.quiz = [...builtIn.quiz, ...builtIn.people, ...from('quiz', 'people')]
  games.puzzles = [...builtIn.puzzles, ...from('puzzles')]
  games.people = []
}
