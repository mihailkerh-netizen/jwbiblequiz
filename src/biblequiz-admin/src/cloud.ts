import { tg } from './telegram'

const URL_ = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_KEY
const PREFIX = 'biblequiz_'
const SCORE = 'biblequiz_total_points_v1'

export const online = () => Boolean(tg()?.initData && URL_)

export async function api(action: string, extra: object = {}) {
  const res = await fetch(`${URL_}/functions/v1/game`, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ initData: tg().initData, action, ...extra }),
    signal: AbortSignal.timeout(6000),
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(`Ошибка ${res.status}: ${body.error ?? body.message ?? 'функция game не отвечает'}`)
  }
  return res.json()
}

const snapshot = () => Object.fromEntries(
  Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).map((k) => [k, localStorage.getItem(k)!]))

// Состояние привязки показывается в профиле
export let cloudError = ''
export let isAdmin = false
let last = ''
export async function save() {
  const progress = snapshot()
  const text = JSON.stringify(progress)
  if (text === last) return
  await api('save', { progress, score: Number(progress[SCORE]) || 0 })
  last = text
}

// Вызывается до запуска игры: подтягивает прогресс аккаунта, потом сохраняет изменения
export async function startCloud() {
  if (!online()) return
  try {
    const { id, player, admin } = await api('load')
    isAdmin = Boolean(admin)
    const owner = localStorage.getItem('owner_biblequiz')
    const other = owner !== null && owner !== String(id)
    if (other) Object.keys(snapshot()).forEach((k) => localStorage.removeItem(k))
    if (player && (other || player.score >= (Number(localStorage.getItem(SCORE)) || 0))) {
      Object.entries(player.progress as Record<string, string>).forEach(([k, v]) => localStorage.setItem(k, v))
    }
    localStorage.setItem('owner_biblequiz', String(id))
    const run = () => { save().catch(console.warn) }
    run()
    setInterval(run, 5000)
    document.addEventListener('visibilitychange', run)
  } catch (e) {
    cloudError = (e as Error).message
    console.warn(e) // без сети играем с локальным прогрессом
  }
}
