// Edge Function "game": проверяет игрока Telegram, хранит прогресс и отдаёт рейтинг
const URL_ = Deno.env.get('SUPABASE_URL')!
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const BOT = Deno.env.get('BOT_TOKEN')!
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, content-type' }
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors })
const enc = new TextEncoder()

async function hmac(key: BufferSource, text: string) {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(text)))
}

async function verify(initData: string) {
  const p = new URLSearchParams(initData)
  const hash = p.get('hash')
  p.delete('hash')
  const check = [...p].map(([k, v]) => `${k}=${v}`).sort().join('\n')
  const sign = await hmac(await hmac(enc.encode('WebAppData'), BOT), check)
  const hex = [...sign].map((b) => b.toString(16).padStart(2, '0')).join('')
  if (hex !== hash || Date.now() / 1000 - Number(p.get('auth_date')) > 86400) return null
  return JSON.parse(p.get('user') ?? 'null') as { id: number } | null
}

async function db(path: string, method = 'GET', body?: unknown) {
  const res = await fetch(`${URL_}/rest/v1/${path}`, {
    method,
    headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=representation' },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

// Понедельник текущей недели (UTC)
function week() {
  const d = new Date()
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
  return d.toISOString().slice(0, 10)
}

// Слова берутся из базы, поэтому финиш проверяет сервер, а не телефон игрока
async function answers(cross: string, lang: string): Promise<string[]> {
  const [row] = await db(`questions?id=eq.${encodeURIComponent(cross)}&game=eq.crossword`)
  if (!row) return []
  return String(row.data[lang === 'ua' ? 'ua' : 'ru']).split('\n').filter((l) => l.trim())
    .map((l) => (l.match(/^\s*(.+?)\s*[-–—:]\s+/)?.[1] ?? '').toUpperCase().replace(/Ё/g, 'Е').replace(/[^А-ЯІЇЄҐ]/g, ''))
}

async function race(action: string, id: number, name: string, body: Record<string, any>) {
  if (action === 'race_create') {
    if (!(await answers(body.cross, body.lang)).length) return reply({ error: 'Нет такого кроссворда' }, 404)
    const code = crypto.randomUUID().slice(0, 6)
    await db('races', 'POST', { code, cross_id: body.cross, lang: body.lang === 'ua' ? 'ua' : 'ru' })
    return reply({ code })
  }
  const code = encodeURIComponent(String(body.code ?? '').trim().toLowerCase())
  const [room] = await db(`races?code=eq.${code}`)
  if (!room) return reply({ error: 'Гонка не найдена' }, 404)
  const where = `race_players?code=eq.${code}&user_id=eq.${id}`
  let [mine] = await db(where)
  if (action === 'race_join' && !mine) [mine] = await db('race_players', 'POST', { code: room.code, user_id: id, name })
  if (!mine) return reply({ error: 'Сначала войдите в гонку' }, 400)

  const need = await answers(room.cross_id, room.lang)
  if (action === 'race_state' && mine.ms === null) {
    const sent = new Set(Array.isArray(body.words) ? body.words : [])
    const count = need.filter((w) => sent.has(w)).length
    const ms = count === need.length ? Date.now() - Date.parse(mine.started) : null
    await db(where, 'PATCH', { count, ms })
  }
  const list = await db(`race_players?code=eq.${code}&order=ms.asc.nullslast,count.desc`)
  const [item] = await db(`questions?id=eq.${room.cross_id}`)
  return reply({
    code: room.code, lang: room.lang, total: need.length, item: { id: `race-${room.code}`, data: item.data },
    players: list.map((p: any) => ({ name: p.name, count: p.count, ms: p.ms, me: p.user_id === id })),
  })
}

// Выдаёт админскую сессию только владельцу, чей Telegram проверен выше
async function adminToken() {
  const headers = { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, 'Content-Type': 'application/json' }
  const post = async (path: string, body: unknown) => {
    const res = await fetch(`${URL_}/auth/v1/${path}`, { method: 'POST', headers, body: JSON.stringify(body) })
    if (!res.ok) throw new Error(await res.text())
    return res.json()
  }
  const link = await post('admin/generate_link', { type: 'magiclink', email: Deno.env.get('ADMIN_EMAIL') })
  const session = await post('verify', { type: 'magiclink', token_hash: link.hashed_token })
  return session.access_token as string
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  try {
    const body = await req.json()
    const { initData, action, progress, score, name } = body
    const user = await verify(initData ?? '')
    if (!user) return reply({ error: 'Не удалось проверить игрока' }, 401)
    const [me] = await db(`players?id=eq.${user.id}`)

    const admin = (Deno.env.get('ADMIN_TG_ID') ?? '').split(',').map((s) => s.trim()).includes(String(user.id))
    if (action === 'load') return reply({ id: user.id, player: me ?? null, admin })
    if (action === 'admin') return admin ? reply({ token: await adminToken() }) : reply({ error: 'Нет прав' }, 403)

    if (action === 'save') {
      const old = me?.score ?? 0
      // Баллы не уменьшаются, за один раз принимается не больше 1000
      const next = Math.min(Math.max(old, Math.floor(Number(score) || 0)), old + 1000)
      const w = week()
      await db('players', 'POST', {
        id: user.id,
        name: me?.name ?? `Игрок ${Math.floor(1000 + Math.random() * 9000)}`,
        progress, score: next, week: w,
        week_score: (me?.week === w ? me.week_score : 0) + next - old,
      })
      return reply({ ok: true })
    }

    if (action === 'name') {
      const clean = String(name ?? '').trim().slice(0, 20)
      if (clean && me) await db(`players?id=eq.${user.id}`, 'PATCH', { name: clean })
      return reply({ ok: true })
    }

    if (action === 'top') {
      const col = progress === 'week' ? 'week_score' : 'score'
      const filter = col === 'week_score' ? `&week=eq.${week()}` : ''
      const list = await db(`players?select=id,name,${col}&${col}=gt.0${filter}&order=${col}.desc&limit=1000`)
      return reply(list.map((r: Record<string, unknown>) => ({ name: r.name, score: r[col], me: r.id === user.id })))
    }
    return await race(action, user.id, me?.name ?? 'Игрок', body)
  } catch (e) {
    console.error(e)
    return reply({ error: 'Ошибка сервера' }, 500)
  }
})
