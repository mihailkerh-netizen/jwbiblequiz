// Звуки создаются браузером, аудиофайлы не нужны
let ctx: AudioContext | null = null
let off = false
try { off = localStorage.getItem('sound_off') === '1' } catch { /* без сохранения */ }

function play(notes: number[], step = 0.1, volume = 0.12) {
  if (off || !ctx) return
  notes.forEach((freq, i) => {
    const o = ctx!.createOscillator()
    const g = ctx!.createGain()
    const t = ctx!.currentTime + i * step
    o.frequency.value = freq
    g.gain.setValueAtTime(volume, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + step * 2)
    o.connect(g).connect(ctx!.destination)
    o.start(t)
    o.stop(t + step * 2)
  })
}

export function initSound() {
  // Телефоны разрешают звук только после нажатия
  document.addEventListener('pointerdown', (e) => {
    ctx ??= new AudioContext()
    ctx.resume()
    if ((e.target as Element).closest('button')) play([420], 0.04, 0.05)
  })

  // Следим, когда на экране появляется правильный или неправильный ответ
  let before = ''
  new MutationObserver(() => {
    const has = (s: string) => document.querySelector(s) !== null
    const now = has('.answer-wrong, .feedback-timeout') ? 'wrong'
      : has('.feedback-correct') ? 'win' + document.querySelectorAll('.answer-correct').length
      : has('.answer-correct') ? 'ok' + document.querySelectorAll('.answer-correct').length
      : ''
    if (now === before) return
    before = now
    if (now === 'wrong') play([220, 165], 0.15)
    else if (now.startsWith('win')) play([523, 659, 784, 1047])
    else if (now) play([659, 988])
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] })

  const button = document.createElement('button')
  button.textContent = off ? '🔇' : '🔊'
  button.setAttribute('aria-label', 'Звук')
  button.style.cssText = 'position:fixed;right:12px;bottom:calc(92px + env(safe-area-inset-bottom));z-index:60;width:44px;height:44px;border:0;border-radius:50%;background:#fff;box-shadow:0 3px 12px #0003;font-size:20px'
  button.onclick = () => {
    off = !off
    button.textContent = off ? '🔇' : '🔊'
    try { localStorage.setItem('sound_off', off ? '1' : '0') } catch { /* без сохранения */ }
  }
  document.body.appendChild(button)
}
