import { cloudError, isAdmin, online } from './cloud'
import { tg } from './telegram'
import type { Language } from './data/games'

export default function Account({ language }: { language: Language }) {
  const ru = language === 'ru'
  const user = tg()?.initDataUnsafe?.user
  return (
    <div style={{ padding: 16, margin: '12px 0', borderRadius: 16, background: '#fff', color: '#242943' }}>
      {!online() ? (
        <p>{ru ? 'Гость. Открой игру через бота в Telegram, чтобы прогресс сохранялся.' : 'Гість. Відкрий гру через бота в Telegram, щоб прогрес зберігався.'}</p>
      ) : (
        <>
          <p><b>Telegram: {user?.first_name}</b>{isAdmin ? ' · админ' : ''}</p>
          <p style={{ fontSize: 13 }}>ID: <span style={{ userSelect: 'all' }}>{user?.id}</span></p>
          <p>{cloudError
            ? `⚠️ ${ru ? 'Прогресс не сохраняется' : 'Прогрес не зберігається'}. ${cloudError}`
            : `✅ ${ru ? 'Аккаунт привязан, прогресс сохраняется' : 'Акаунт прив’язаний, прогрес зберігається'}`}</p>
        </>
      )}
    </div>
  )
}
