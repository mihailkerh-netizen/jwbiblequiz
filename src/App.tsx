import { useEffect, useState } from 'react'
import './App.css'
import './Game.css'
import Admin from './Admin'
import Crossword from './Crossword'
import Path from './Path'
import Rating from './Rating'
import Race from './Race'
import Alias from './Alias'
import Mistakes, { addMistake, readMistakes } from './Mistakes'
import Welcome from './Welcome'
import Account from './Account'
import { isAdmin } from './cloud'
import { loadQuestions } from './api'
import { tg, openLink } from './telegram'

import {
  games,
  getRandomQuestions,
  getAvailableQuestionCount,
  markQuestionAsSeen,
  type GameType,
  type Language,
  type GameQuestion,
  type Difficulty,
  type QuestionCategory,
} from './data/games'

type Tab = 'home' | 'games' | 'library' | 'rating' | 'profile'

const POINTS: Record<Difficulty, number> = {
  easy: 10,
  medium: 20,
  hard: 30,
}

const QUESTION_LIMIT = 10
const BONUS_STORAGE_KEY = 'biblequiz_library_daily_bonus_v1'
const TOTAL_POINTS_STORAGE_KEY = 'biblequiz_total_points_v1'

interface DailyBonusState {
  lastClaimDate: string
  streak: number
  totalBonus: number
}

const emptyBonusState: DailyBonusState = {
  lastClaimDate: '',
  streak: 0,
  totalBonus: 0,
}

function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function daysBetween(dateA: string, dateB: string): number {
  if (!dateA || !dateB) return Number.POSITIVE_INFINITY

  const [yearA, monthA, dayA] = dateA.split('-').map(Number)
  const [yearB, monthB, dayB] = dateB.split('-').map(Number)

  const timeA = Date.UTC(yearA, monthA - 1, dayA)
  const timeB = Date.UTC(yearB, monthB - 1, dayB)

  return Math.round((timeB - timeA) / 86_400_000)
}

function readDailyBonusState(): DailyBonusState {
  if (typeof window === 'undefined') return emptyBonusState

  try {
    const saved = window.localStorage.getItem(BONUS_STORAGE_KEY)
    if (!saved) return emptyBonusState

    const parsed: unknown = JSON.parse(saved)
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('lastClaimDate' in parsed) ||
      !('streak' in parsed) ||
      !('totalBonus' in parsed)
    ) {
      return emptyBonusState
    }

    const value = parsed as DailyBonusState

    if (
      typeof value.lastClaimDate !== 'string' ||
      typeof value.streak !== 'number' ||
      typeof value.totalBonus !== 'number'
    ) {
      return emptyBonusState
    }

    return value
  } catch {
    return emptyBonusState
  }
}

function claimDailyLibraryBonus(): {
  state: DailyBonusState
  awarded: number
} {
  const previous = readDailyBonusState()
  const today = getLocalDateKey()

  if (previous.lastClaimDate === today) {
    return { state: previous, awarded: 0 }
  }

  const difference = daysBetween(previous.lastClaimDate, today)

  // Серия длится максимум 7 дней. На 8-й день начинается новый цикл.
  // Если пользователь пропустил день, серия также начинается заново.
  const nextStreak =
    difference === 1 && previous.streak > 0 && previous.streak < 7
      ? previous.streak + 1
      : 1

  const awarded = Math.min(nextStreak, 3) * 10

  const nextState: DailyBonusState = {
    lastClaimDate: today,
    streak: nextStreak,
    totalBonus: previous.totalBonus + awarded,
  }

  try {
    window.localStorage.setItem(
      BONUS_STORAGE_KEY,
      JSON.stringify(nextState),
    )
  } catch {
    // Если браузер запрещает localStorage, переход на JW.org всё равно работает.
  }

  return { state: nextState, awarded }
}

function readSavedTotalPoints(): number {
  if (typeof window === 'undefined') return 0

  try {
    const value = Number(
      window.localStorage.getItem(TOTAL_POINTS_STORAGE_KEY) ?? 0,
    )
    return Number.isFinite(value) && value >= 0 ? value : 0
  } catch {
    return 0
  }
}

const LIBRARY_URLS: Record<Language, string> = {
  ru: 'https://www.jw.org/ru/библиотека/',
  ua: 'https://www.jw.org/uk/бібліотека/',
}

const translations = {
  ru: {
    guest: 'Гость',
    home: 'Главная',
    games: 'Игры',
    library: 'Библиотека',
    rating: 'Рейтинг',
    profile: 'Профиль',
    welcome: 'ИЗУЧАЙ БИБЛИЮ ИГРАЯ',
    title: 'Проверь свои знания Библии',
    subtitle:
      'Отвечай на вопросы, узнавай интересные факты и развивай свои знания.',
    start: 'Начать игру',
    daily: 'Игра дня',
    dailyTitle: 'Насколько хорошо ты знаешь Библию?',
    dailyText: 'Проверь себя в небольшой викторине.',
    chooseGame: 'Выбери игру',
    chooseGameText: 'Выбери направление, которое тебе интересно.',
    quiz: 'Библейская викторина',
    quizDescription: 'Проверь свои знания библейских событий.',
    puzzles: 'Головоломки',
    puzzlesDescription:
      'Разгадывай загадки и устанавливай последовательность событий.',
    people: 'Библейские персонажи',
    peopleDescription: 'Угадывай людей по описанию их жизни.',
    competition: 'Соревнования',
    competitionDescription:
      'В будущем здесь появятся турниры и игры с друзьями.',
    chooseDifficulty: 'Выбери сложность',
    easy: 'Лёгкий',
    medium: 'Средний',
    hard: 'Сложный',
    easyDescription: 'Основные библейские события и персонажи.',
    mediumDescription: 'Вопросы, требующие внимания и понимания.',
    hardDescription: 'Более сложные детали и библейские знания.',
    points: 'баллов за ответ',
    available: 'доступно вопросов',
    begin: 'Начать',
    back: 'Назад',
    question: 'Вопрос',
    of: 'из',
    seconds: 'сек.',
    correct: 'Правильно!',
    incorrect: 'Не совсем правильно',
    timeUp: 'Время вышло!',
    correctAnswer: 'Правильный ответ:',
    explanation: 'Объяснение',
    next: 'Следующий вопрос',
    finish: 'Завершить',
    result: 'Результат игры',
    yourResult: 'Твой результат',
    correctAnswers: 'Правильных ответов',
    earnedPoints: 'Заработано баллов',
    accuracy: 'Точность',
    playAgain: 'Играть снова',
    backToGames: 'К выбору игр',
    noQuestions: 'Пока нет вопросов для этой игры.',
    libraryTitle: 'Библиотека JW.org',
    libraryText:
      'Официальная библиотека публикаций, основанных на Библии. Сайт откроется в новой вкладке.',
    libraryOpen: 'Открыть библиотеку JW.org',
    bonusTitle: 'Ежедневный бонус',
    bonusStreak: 'Дней подряд',
    bonusToday: 'Сегодня начислено',
    bonusAlready: 'Бонус за сегодня уже получен.',
    bonusClaimed: 'Бонус начислен!',
    bonusOpenHint: 'Нажми кнопку ниже, чтобы перейти к библиотеке JW.org.',
    bonusCycle: 'После 7-го дня серия начинается заново.',
    popular: 'Популярные темы',
    faith: 'Вера',
    wisdom: 'Мудрость',
    courage: 'Мужество',
    friendship: 'Дружба',
    ratingTitle: 'Рейтинг игроков',
    week: 'За неделю',
    allTime: 'За всё время',
    profileTitle: 'Мой профиль',
    statistics: 'Статистика',
    gamesPlayed: 'Сыграно игр',
    totalPoints: 'Всего баллов',
    achievements: 'Достижения',
    firstGame: 'Первая игра',
    goodKnowledge: 'Знаток Библии',
    appName: 'BibleQuiz',
    homeDescription: 'Изучай Библию с интересом!',
    noHistory: 'История игр появится здесь.',
    correctShort: 'верно',
    secondsLeft: 'Осталось времени',
    source: 'Источник: jw.org',
    noAvailableQuestions: 'Вопросы этого уровня пока закончились.',
  },
  ua: {
    guest: 'Гість',
    home: 'Головна',
    games: 'Ігри',
    library: 'Бібліотека',
    rating: 'Рейтинг',
    profile: 'Профіль',
    welcome: 'ВИВЧАЙ БІБЛІЮ ГРАЮЧИ',
    title: 'Перевір свої знання Біблії',
    subtitle:
      'Відповідай на запитання, дізнавайся цікаві факти та розвивай свої знання.',
    start: 'Почати гру',
    daily: 'Гра дня',
    dailyTitle: 'Наскільки добре ти знаєш Біблію?',
    dailyText: 'Перевір себе в невеликій вікторині.',
    chooseGame: 'Обери гру',
    chooseGameText: 'Обери напрямок, який тобі цікавий.',
    quiz: 'Біблійна вікторина',
    quizDescription: 'Перевір свої знання біблійних подій.',
    puzzles: 'Головоломки',
    puzzlesDescription:
      'Розгадуй загадки та встановлюй послідовність подій.',
    people: 'Біблійні персонажі',
    peopleDescription: 'Вгадуй людей за описом їхнього життя.',
    competition: 'Змагання',
    competitionDescription:
      'Незабаром тут з’являться турніри та ігри з друзями.',
    chooseDifficulty: 'Обери складність',
    easy: 'Легкий',
    medium: 'Середній',
    hard: 'Складний',
    easyDescription: 'Основні біблійні події та персонажі.',
    mediumDescription: 'Запитання, що потребують уваги та розуміння.',
    hardDescription: 'Складніші деталі та біблійні знання.',
    points: 'балів за відповідь',
    available: 'доступно запитань',
    begin: 'Почати',
    back: 'Назад',
    question: 'Запитання',
    of: 'з',
    seconds: 'сек.',
    correct: 'Правильно!',
    incorrect: 'Не зовсім правильно',
    timeUp: 'Час вийшов!',
    correctAnswer: 'Правильна відповідь:',
    explanation: 'Пояснення',
    next: 'Наступне запитання',
    finish: 'Завершити',
    result: 'Результат гри',
    yourResult: 'Твій результат',
    correctAnswers: 'Правильних відповідей',
    earnedPoints: 'Зароблено балів',
    accuracy: 'Точність',
    playAgain: 'Грати знову',
    backToGames: 'До вибору ігор',
    noQuestions: 'Поки немає запитань для цієї гри.',
    libraryTitle: 'Бібліотека JW.org',
    libraryText:
      'Офіційна бібліотека публікацій, що ґрунтуються на Біблії. Сайт відкриється в новій вкладці.',
    libraryOpen: 'Відкрити бібліотеку JW.org',
    bonusTitle: 'Щоденний бонус',
    bonusStreak: 'Днів поспіль',
    bonusToday: 'Сьогодні нараховано',
    bonusAlready: 'Бонус за сьогодні вже отримано.',
    bonusClaimed: 'Бонус нараховано!',
    bonusOpenHint: 'Натисни кнопку нижче, щоб перейти до бібліотеки JW.org.',
    bonusCycle: 'Після 7-го дня серія починається знову.',
    popular: 'Популярні теми',
    faith: 'Віра',
    wisdom: 'Мудрість',
    courage: 'Мужність',
    friendship: 'Дружба',
    ratingTitle: 'Рейтинг гравців',
    week: 'За тиждень',
    allTime: 'За весь час',
    profileTitle: 'Мій профіль',
    statistics: 'Статистика',
    gamesPlayed: 'Зіграно ігор',
    totalPoints: 'Усього балів',
    achievements: 'Досягнення',
    firstGame: 'Перша гра',
    goodKnowledge: 'Знавець Біблії',
    appName: 'BibleQuiz',
    homeDescription: 'Вивчай Біблію із цікавістю!',
    noHistory: 'Історія ігор з’явиться тут.',
    correctShort: 'правильно',
    secondsLeft: 'Залишилося часу',
    source: 'Джерело: jw.org',
    noAvailableQuestions: 'Запитання цього рівня поки закінчилися.',
  },
} satisfies Record<Language, Record<string, string>>

const categoryNames: Record<Language, Record<QuestionCategory, string>> = {
  ru: {
    god: 'Иегова Бог',
    bible: 'Библия',
    jesus: 'Иисус Христос',
    people: 'Библейские персонажи',
    events: 'Библейские события',
    geography: 'География',
    prophecy: 'Пророчества',
    kingdom: 'Царство Бога',
    worship: 'Поклонение Богу',
    qualities: 'Качества',
    family: 'Семья',
    christians: 'Христиане',
  },
  ua: {
    god: 'Бог Єгова',
    bible: 'Біблія',
    jesus: 'Ісус Христос',
    people: 'Біблійні персонажі',
    events: 'Біблійні події',
    geography: 'Географія',
    prophecy: 'Пророцтва',
    kingdom: 'Боже Царство',
    worship: 'Поклоніння Богові',
    qualities: 'Риси характеру',
    family: 'Сім’я',
    christians: 'Християни',
  },
}

const gameInfo: Record<GameType, { icon: string; color: string }> = {
  quiz: { icon: '📖', color: 'purple' },
  puzzles: { icon: '🧩', color: 'orange' },
  people: { icon: '👤', color: 'blue' },
}

function App() {
  const [language, setLanguage] = useState<Language>('ru')
  const [tab, setTab] = useState<Tab>('home')

  const [activeGame, setActiveGame] = useState<GameType | null>(null)
  const [difficulty, setDifficulty] = useState<Difficulty>('easy')

  const [questions, setQuestions] = useState<GameQuestion[]>([])
  const [questionIndex, setQuestionIndex] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null)
  const [timedOut, setTimedOut] = useState(false)
  const [seconds, setSeconds] = useState(30)

  const [score, setScore] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [finished, setFinished] = useState(false)

  const [gamesPlayed, setGamesPlayed] = useState(() => {
    try { return Number(localStorage.getItem('biblequiz_games_played')) || 0 } catch { return 0 }
  })
  const [admin, setAdmin] = useState(false)
  const [crossword, setCrossword] = useState(false)
  const [path, setPath] = useState(false)
  const [review, setReview] = useState(false)
  const [race, setRace] = useState(() => {
    const invite = tg()?.initDataUnsafe?.start_param
    return Boolean(invite) && !invite!.startsWith('a_')
  })
  const [alias, setAlias] = useState(() => Boolean(tg()?.initDataUnsafe?.start_param?.startsWith('a_') || sessionStorage.getItem('alias_room')))
  const [, setLoaded] = useState(false)
  const [totalPoints, setTotalPoints] = useState<number>(readSavedTotalPoints)

  const [bonusState, setBonusState] =
    useState<DailyBonusState>(readDailyBonusState)
  const [lastBonusAwarded, setLastBonusAwarded] = useState(0)

  const t = translations[language]

  const currentQuestion = questions[questionIndex]
  const answered = selectedAnswer !== null || timedOut

  const isCorrect =
    selectedAnswer !== null &&
    currentQuestion !== undefined &&
    selectedAnswer === currentQuestion.correctIndex

  const questionCount = questions.length

  useEffect(() => {
    try {
      window.localStorage.setItem(
        TOTAL_POINTS_STORAGE_KEY,
        String(totalPoints),
      )
    } catch {
      // Статистика продолжит работать в текущем сеансе.
    }
  }, [totalPoints])

  useEffect(() => {
    loadQuestions().then(() => setLoaded(true)).catch(console.warn)
  }, [])

  useEffect(() => {
    try { localStorage.setItem('biblequiz_games_played', String(gamesPlayed)) } catch { /* без сохранения */ }
  }, [gamesPlayed])

  // Системная кнопка «Назад» в Telegram
  useEffect(() => {
    const back = () => {
      if (admin) setAdmin(false)
      else if (path) setPath(false)
      else if (review) setReview(false)
      else if (race) setRace(false)
      else if (alias) setAlias(false)
      else if (crossword) setCrossword(false)
      else if (activeGame) returnToGames()
      else setTab('home')
    }
    const sync = () => {
      const button = tg()?.initData ? tg().BackButton : null
      if (!button) return
      button.onClick(back)
      if (admin || review || race || alias || path || crossword || activeGame || tab !== 'home') button.show()
      else button.hide()
    }
    sync()
    window.addEventListener('tg-ready', sync)
    return () => {
      window.removeEventListener('tg-ready', sync)
      tg()?.BackButton?.offClick(back)
    }
  })

  // Таймер включается только в библейской викторине.
  useEffect(() => {
    if (
      activeGame !== 'quiz' ||
      finished ||
      answered ||
      questionCount === 0 ||
      !currentQuestion
    ) {
      return
    }

    const timer = window.setInterval(() => {
      setSeconds((previous) => {
        if (previous <= 1) {
          window.clearInterval(timer)
          markQuestionAsSeen(activeGame, difficulty, currentQuestion.id)
          setTimedOut(true)
          return 0
        }

        return previous - 1
      })
    }, 1000)

    return () => window.clearInterval(timer)
  }, [
    activeGame,
    difficulty,
    questionIndex,
    currentQuestion?.id,
    finished,
    answered,
    questionCount,
  ])

  // Сохраняет очки, если игрок вышел посреди игры
  function keepScore() {
    if (!finished && score > 0) setTotalPoints((previous) => previous + score)
    setScore(0)
  }

  function openLibrary() {
    setActiveGame(null)
    setQuestions([])
    setQuestionIndex(0)
    setFinished(false)
    setTab('library')

    const result = claimDailyLibraryBonus()
    setBonusState(result.state)
    setLastBonusAwarded(result.awarded)

    if (result.awarded > 0) {
      setTotalPoints((previous) => previous + result.awarded)
    }

    // Открываем официальный раздел библиотеки в новой вкладке.
    // Сам переход запускается непосредственно нажатием пользователя.
    openLink(LIBRARY_URLS[language])
  }

  function startGame(type: GameType, level: Difficulty) {
    const selectedQuestions = getRandomQuestions(
      games[type],
      level,
      type,
      QUESTION_LIMIT,
    ).map((question) => {
      // Перемешиваем варианты одинаково для обоих языков
      const order = question.options.ru.map((_, i) => i).sort(() => Math.random() - 0.5)
      return {
        ...question,
        options: {
          ru: order.map((i) => question.options.ru[i]),
          ua: order.map((i) => question.options.ua[i]),
        },
        correctIndex: order.indexOf(question.correctIndex),
      }
    })

    if (selectedQuestions.length === 0) return

    setActiveGame(type)
    setDifficulty(level)
    setQuestions(selectedQuestions)
    setQuestionIndex(0)
    setSelectedAnswer(null)
    setTimedOut(false)
    setSeconds(30)
    setScore(0)
    setCorrectCount(0)
    setFinished(false)
    setTab('games')
  }

  function chooseAnswer(index: number) {
    if (answered || finished || !currentQuestion || !activeGame) return

    setSelectedAnswer(index)
    markQuestionAsSeen(activeGame, difficulty, currentQuestion.id)
    if (index !== currentQuestion.correctIndex) addMistake(currentQuestion.id)

    if (index === currentQuestion.correctIndex) {
      setScore((previous) => previous + POINTS[difficulty])
      setCorrectCount((previous) => previous + 1)
    }
  }

  function nextQuestion() {
    if (timedOut && currentQuestion) addMistake(currentQuestion.id)
    if (questionIndex + 1 >= questionCount) {
      setFinished(true)
      setGamesPlayed((previous) => previous + 1)
      setTotalPoints((previous) => previous + score)
      return
    }

    setQuestionIndex((previous) => previous + 1)
    setSelectedAnswer(null)
    setTimedOut(false)
    setSeconds(30)
  }

  function returnToGames() {
    keepScore()
    setActiveGame(null)
    setFinished(false)
    setQuestions([])
    setQuestionIndex(0)
    setSelectedAnswer(null)
    setTimedOut(false)
    setSeconds(30)
    setTab('games')
  }

  function getGameTitle(type: GameType) {
    if (type === 'quiz') return t.quiz
    if (type === 'puzzles') return t.puzzles
    return t.people
  }

  function renderGameScreen() {
    if (!activeGame) return null

    if (finished) {
      const accuracy =
        questionCount > 0
          ? Math.round((correctCount / questionCount) * 100)
          : 0

      return (
        <section className="game-screen">
          <div className="game-result">
            <div className="result-icon">🏆</div>
            <p className="game-eyebrow">{t.result}</p>
            <h1>{t.yourResult}</h1>

            <div className="result-score">
              <strong>{score}</strong>
              <span>{t.earnedPoints}</span>
            </div>

            <div className="result-stats">
              <div className="result-stat">
                <strong>{correctCount}/{questionCount}</strong>
                <span>{t.correctAnswers}</span>
              </div>

              <div className="result-stat">
                <strong>{accuracy}%</strong>
                <span>{t.accuracy}</span>
              </div>
            </div>

            <button
              className="game-primary-button primary-button"
              onClick={() => startGame(activeGame, difficulty)}
            >
              {t.playAgain}
            </button>

            <button
              className="game-secondary-button secondary-button"
              onClick={returnToGames}
            >
              {t.backToGames}
            </button>
          </div>
        </section>
      )
    }

    if (!currentQuestion) {
      return (
        <section className="game-screen">
          <p>{t.noQuestions}</p>
          <button
            className="game-secondary-button secondary-button"
            onClick={returnToGames}
          >
            {t.backToGames}
          </button>
        </section>
      )
    }

    const options = currentQuestion.options[language]
    const correctAnswer = options[currentQuestion.correctIndex]

    return (
      <section className="game-screen">
        <div className="game-topline">
          <button
            className="game-back-button back-button"
            onClick={returnToGames}
          >
            ← {t.back}
          </button>

          <span className="game-category">{getGameTitle(activeGame)}</span>
        </div>

        <div className="game-progress-info game-counter">
          <span>
            {t.question} {questionIndex + 1} {t.of} {questionCount}
          </span>

          <span>
            {POINTS[difficulty]} {t.points}
          </span>
        </div>

        <div className="game-progress">
          <div
            className="game-progress-fill"
            style={{
              width: `${((questionIndex + 1) / questionCount) * 100}%`,
            }}
          />
        </div>

        {activeGame === 'quiz' && (
          <div
            className={`quiz-timer ${
              seconds <= 10 ? 'timer-warning' : ''
            }`}
          >
            <span>⏱</span>
            <strong>{seconds}</strong>
            <span>{t.seconds}</span>
          </div>
        )}

        <div className="question-card">
          <p className="game-eyebrow">
            {categoryNames[language][currentQuestion.category]}
          </p>

          <h1>{currentQuestion.question[language]}</h1>

          {(currentQuestion as { image?: string }).image && (
            <img
              src={(currentQuestion as { image?: string }).image}
              alt=""
              style={{ display: 'block', width: '100%', maxHeight: 320, objectFit: 'contain', margin: '16px 0', borderRadius: 16 }}
            />
          )}

          <div className="answer-list">
            {options.map((option, index) => {
              let answerClass = 'answer-option'

              if (answered && index === currentQuestion.correctIndex) {
                answerClass += ' answer-correct'
              } else if (
                answered &&
                index === selectedAnswer &&
                !isCorrect
              ) {
                answerClass += ' answer-wrong answer-incorrect'
              }

              return (
                <button
                  key={`${currentQuestion.id}-${index}`}
                  className={answerClass}
                  onClick={() => chooseAnswer(index)}
                  disabled={answered}
                >
                  <span className="answer-letter">
                    {String.fromCharCode(65 + index)}
                  </span>

                  <span>{option}</span>

                  {answered && index === currentQuestion.correctIndex && (
                    <span className="answer-mark">✓</span>
                  )}

                  {answered && index === selectedAnswer && !isCorrect && (
                    <span className="answer-mark">×</span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {answered && (
          <div
            className={`answer-feedback ${
              isCorrect
                ? 'feedback-correct'
                : 'feedback-wrong feedback-incorrect'
            }`}
          >
            <h3>
              {timedOut
                ? t.timeUp
                : isCorrect
                  ? t.correct
                  : t.incorrect}
            </h3>

            <p>
              <strong>{t.correctAnswer}</strong> {correctAnswer}
            </p>

            <div className="answer-explanation">
              <strong className="explanation-title">{t.explanation}</strong>
              <p>{currentQuestion.explanation[language]}</p>

              <p className="bible-reference">
                📖 {currentQuestion.bibleReference}
              </p>

              
            </div>

            <button
              className="game-primary-button primary-button"
              onClick={nextQuestion}
            >
              {questionIndex + 1 === questionCount ? t.finish : t.next} →
            </button>
          </div>
        )}
      </section>
    )
  }

  function renderHome() {
    return (
      <>
        <section className="hero-panel">
          <div className="hero-content">
            <p className="welcome-label">{t.welcome}</p>
            <h1>{t.title}</h1>
            <p>{t.subtitle}</p>

            <button
              className="primary-button"
              onClick={() => setTab('games')}
            >
              {t.start} →
            </button>
          </div>

          <div className="hero-decoration">📖</div>
        </section>

        <section className="section-block">
          <div className="section-heading">
            <h2>{t.daily}</h2>
          </div>

          <div className="featured-card">
            <div>
              <span className="featured-label">⭐ BibleQuiz</span>
              <h3>{t.dailyTitle}</h3>
              <p>{t.dailyText}</p>

              <button
                className="primary-button"
                onClick={() => startGame('quiz', (['easy', 'medium', 'hard'] as const)[new Date().getDate() % 3])}
              >
                {t.start} →
              </button>
            </div>

            <div className="featured-icon">🏆</div>
          </div>
        </section>

        <section className="section-block">
          <div className="section-heading">
            <h2>{t.chooseGame}</h2>

            <button
              className="text-button"
              onClick={() => setTab('games')}
            >
              {t.games} →
            </button>
          </div>

          {renderGameCards()}
        </section>
      </>
    )
  }

  function renderGameCards() {
    const items: GameType[] = ['quiz', 'puzzles', 'people']

    return (
      <div className="game-grid">
        {items.map((type) => (
          <button
            key={type}
            className={`game-card ${gameInfo[type].color}`}
            onClick={() => {
              setActiveGame(type)
              setQuestions([])
              setTab('games')
            }}
          >
            <span className="game-icon">{gameInfo[type].icon}</span>

            <span className="game-card-title">{getGameTitle(type)}</span>

            <span className="game-card-description">
              {type === 'quiz'
                ? t.quizDescription
                : type === 'puzzles'
                  ? t.puzzlesDescription
                  : t.peopleDescription}
            </span>

            <span className="game-arrow">→</span>
          </button>
        ))}

        <button className="game-card purple" onClick={() => setReview(true)}>
          <span className="game-icon">🔁</span>
          <span className="game-card-title">{language === 'ru' ? 'Повторить ошибки' : 'Повторити помилки'} ({readMistakes().length})</span>
          <span className="game-arrow">→</span>
        </button>

        <button className="game-card purple" onClick={() => setRace(true)}>
          <span className="game-icon">🏁</span>
          <span className="game-card-title">{language === 'ru' ? 'Гонка' : 'Перегони'}</span>
          <span className="game-arrow">→</span>
        </button>

        {/* Пока режим не готов, карточку видит только администратор */}
        {isAdmin && (
          <button className="game-card purple" onClick={() => setAlias(true)}>
            <span className="game-icon">🗣️</span>
            <span className="game-card-title">{language === 'ru' ? 'Библейский Алиас' : 'Біблійний Аліас'}</span>
            <span className="game-arrow">→</span>
          </button>
        )}

        <button className="game-card purple" onClick={() => setPath(true)}>
          <span className="game-icon">🗺️</span>
          <span className="game-card-title">{language === 'ru' ? 'Путь' : 'Шлях'}</span>
          <span className="game-arrow">→</span>
        </button>

        <button className="game-card purple" onClick={() => setCrossword(true)}>
          <span className="game-icon">✏️</span>
          <span className="game-card-title">{language === 'ru' ? 'Кроссворд' : 'Кросворд'}</span>
          <span className="game-arrow">→</span>
        </button>
      </div>
    )
  }

  function renderDifficultySelection() {
    if (!activeGame) {
      return (
        <>
          <div className="section-heading">
            <h1>{t.chooseGame}</h1>
          </div>

          <p className="section-description">{t.chooseGameText}</p>

          {renderGameCards()}

          <div className="competition-card">
            <span className="game-icon">🏆</span>

            <div>
              <h3>{t.competition}</h3>
              <p>{t.competitionDescription}</p>
            </div>
          </div>
        </>
      )
    }

    const levels: Difficulty[] = ['easy', 'medium', 'hard']

    const availableCount = getAvailableQuestionCount(
      games[activeGame],
      difficulty,
      activeGame,
    )

    return (
      <section className="difficulty-section">
        <button
          className="game-back-button back-button"
          onClick={() => {
            setActiveGame(null)
            setQuestions([])
          }}
        >
          ← {t.back}
        </button>

        <div className="section-heading">
          <h1>{getGameTitle(activeGame)}</h1>
        </div>

        <p className="section-description">{t.chooseDifficulty}</p>

        <div className="difficulty-list">
          {levels.map((level) => {
            const count = getAvailableQuestionCount(
              games[activeGame],
              level,
              activeGame,
            )

            return (
              <button
                key={level}
                className={`difficulty-card difficulty-${level}`}
                onClick={() => setDifficulty(level)}
                aria-pressed={difficulty === level}
              >
                <span className="difficulty-check">
                  {difficulty === level ? '✓' : ''}
                </span>

                <span className="difficulty-content">
                  <strong>{t[level]}</strong>

                  <span>
                    {level === 'easy'
                      ? t.easyDescription
                      : level === 'medium'
                        ? t.mediumDescription
                        : t.hardDescription}
                  </span>

                  <small>
                    {POINTS[level]} {t.points}
                  </small>

                  <small>
                    {count} {t.available}
                  </small>
                </span>
              </button>
            )
          })}
        </div>

        <div className="difficulty-summary">
          <strong>{availableCount}</strong>
          <span>{t.available}</span>
        </div>

        <button
          className="game-primary-button primary-button start-game-button"
          disabled={availableCount === 0}
          onClick={() => startGame(activeGame, difficulty)}
        >
          {t.begin} →
        </button>

        {availableCount === 0 && (
          <p className="section-description">{t.noAvailableQuestions}</p>
        )}
      </section>
    )
  }

  function renderLibrary() {
    const claimedToday =
      bonusState.lastClaimDate === getLocalDateKey()

    return (
      <section className="tab-section">
        <h1>{t.libraryTitle}</h1>
        <p>{t.libraryText}</p>

        <div className="featured-card">
          <div>
            <span className="featured-label">📚 JW.ORG</span>
            <h3>{t.bonusTitle}</h3>
            <p>
              {t.bonusStreak}: {bonusState.streak}/7
            </p>
            <p>
              {t.bonusToday}:{' '}
              {claimedToday
                ? `${Math.min(bonusState.streak, 3) * 10} ⭐`
                : '—'}
            </p>
            <p>
              {lastBonusAwarded > 0
                ? `${t.bonusClaimed} +${lastBonusAwarded} ⭐`
                : claimedToday
                  ? t.bonusAlready
                  : t.bonusOpenHint}
            </p>

            <button
              className="primary-button"
              onClick={openLibrary}
            >
              {t.libraryOpen} →
            </button>
          </div>

          <div className="featured-icon">📖</div>
        </div>

        <p className="section-description">{t.bonusCycle}</p>
      </section>
    )
  }

  function renderRating() {
    return (
      <section className="tab-section">
        <h1>{t.ratingTitle}</h1>

        <Rating language={language} />
      </section>
    )
  }

  function renderProfile() {
    return (
      <section className="tab-section">
        <div className="profile-card">
          <div className="profile-avatar">👤</div>
          <h1>{tg()?.initDataUnsafe?.user?.first_name ?? t.guest}</h1>
          <p>{t.homeDescription}</p>
        </div>

        <h2>{t.statistics}</h2>

        <div className="profile-stats">
          <div className="profile-stat">
            <strong>{gamesPlayed}</strong>
            <span>{t.gamesPlayed}</span>
          </div>

          <div className="profile-stat">
            <strong>{totalPoints}</strong>
            <span>{t.totalPoints}</span>
          </div>
        </div>

        <h2>{t.achievements}</h2>

        <div className="achievement-card">
          <span>🎮</span>
          <div>
            <strong>{t.firstGame}</strong>
            <p>{gamesPlayed > 0 ? '✓' : '—'}</p>
          </div>
        </div>

        <div className="achievement-card">
          <span>📚</span>
          <div>
            <strong>{t.goodKnowledge}</strong>
            <p>{totalPoints >= 100 ? '✓' : '—'}</p>
          </div>
        </div>

        <Account language={language} />
        {(window.location.search.includes('admin') || isAdmin) && (
          <button className="text-button" onClick={() => setAdmin(true)}>⚙️ Админ</button>
        )}
      </section>
    )
  }

  function renderContent() {
    if (admin) return <Admin onClose={() => setAdmin(false)} />
    if (review) return <Mistakes language={language} onClose={() => setReview(false)} />
    if (race) return <Race language={language} onClose={() => setRace(false)} />
    if (alias) return <Alias language={language} onClose={() => setAlias(false)} />
    if (path) return (
      <Path language={language} onClose={() => setPath(false)}
        onScore={(points) => setTotalPoints((previous) => previous + points)} />
    )
    if (crossword) return (
      <Crossword language={language} onClose={() => setCrossword(false)}
        onScore={(points) => setTotalPoints((previous) => previous + points)} />
    )
    if (activeGame && questions.length > 0) return renderGameScreen()
    if (tab === 'home') return renderHome()
    if (tab === 'games') return renderDifficultySelection()
    if (tab === 'library') return renderLibrary()
    if (tab === 'rating') return renderRating()
    if (tab === 'profile') return renderProfile()
    return renderHome()
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button
          className="brand"
          onClick={() => {
            setActiveGame(null)
            setQuestions([])
            setQuestionIndex(0)
            setFinished(false)
            keepScore()
            setAdmin(false)
            setCrossword(false)
            setPath(false)
            setRace(false)
            setAlias(false)
            setReview(false)
            setTab('home')
          }}
        >
          <span className="brand-icon">📖</span>
          <span>{t.appName}</span>
        </button>

        <div className="topbar-actions">
          <div className="language-switch">
            <button
              className={language === 'ru' ? 'active' : ''}
              onClick={() => setLanguage('ru')}
            >
              RU
            </button>

            <button
              className={language === 'ua' ? 'active' : ''}
              onClick={() => setLanguage('ua')}
            >
              UA
            </button>
          </div>

          <button
            className="profile-button"
            onClick={() => {
              setActiveGame(null)
              setQuestions([])
              setQuestionIndex(0)
              setFinished(false)
              keepScore()
              setAdmin(false)
              setCrossword(false)
              setPath(false)
              setRace(false)
              setAlias(false)
              setReview(false)
              setTab('profile')
            }}
          >
            👤
          </button>
        </div>
      </header>

      <main className="page-content">{renderContent()}</main>

      {!activeGame && !admin && !crossword && !path && !race && !review && (
        <nav className="bottom-nav">
          <button
            className={tab === 'home' ? 'active' : ''}
            onClick={() => setTab('home')}
          >
            <span>⌂</span>
            {t.home}
          </button>

          <button
            className={tab === 'games' ? 'active' : ''}
            onClick={() => setTab('games')}
          >
            <span>🎮</span>
            {t.games}
          </button>

          <button
            className={tab === 'library' ? 'active' : ''}
            onClick={() => setTab('library')}
          >
            <span>📚</span>
            {t.library}
          </button>

          <button
            className={tab === 'rating' ? 'active' : ''}
            onClick={() => setTab('rating')}
          >
            <span>🏆</span>
            {t.rating}
          </button>

          <button
            className={tab === 'profile' ? 'active' : ''}
            onClick={() => setTab('profile')}
          >
            <span>👤</span>
            {t.profile}
          </button>
        </nav>
      )}

      <footer className="app-footer">BibleQuiz © 2026</footer>
      <Welcome language={language} />
    </div>
  )
}

export default App

