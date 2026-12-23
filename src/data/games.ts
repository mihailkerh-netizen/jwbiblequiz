export type Language = 'ru' | 'ua'

export type GameType = 'quiz' | 'puzzles' | 'people'

export type Difficulty = 'easy' | 'medium' | 'hard'

export type QuestionCategory =
  | 'god'
  | 'bible'
  | 'jesus'
  | 'people'
  | 'events'
  | 'geography'
  | 'prophecy'
  | 'kingdom'
  | 'worship'
  | 'qualities'
  | 'family'
  | 'christians'

export interface GameQuestion {
  id: string
  difficulty: Difficulty
  category: QuestionCategory
  question: Record<Language, string>
  options: Record<Language, string[]>
  correctIndex: number
  explanation: Record<Language, string>
  bibleReference: string
  sourceTitle: string
  sourceUrl: string
}

interface QuestionInput {
  id: string
  difficulty: Difficulty
  category: QuestionCategory
  ru: string
  ua: string
  optionsRu: string[]
  optionsUa: string[]
  correct: number
  explanationRu: string
  explanationUa: string
  bibleReference: string
  sourceTitle: string
  sourceUrl: string
}

function createQuestion(input: QuestionInput): GameQuestion {
  return {
    id: input.id,
    difficulty: input.difficulty,
    category: input.category,
    question: {
      ru: input.ru,
      ua: input.ua,
    },
    options: {
      ru: input.optionsRu,
      ua: input.optionsUa,
    },
    correctIndex: input.correct,
    explanation: {
      ru: input.explanationRu,
      ua: input.explanationUa,
    },
    bibleReference: input.bibleReference,
    sourceTitle: input.sourceTitle,
    sourceUrl: input.sourceUrl,
  }
}

const BIBLE_STORIES =
  'https://www.jw.org/ru/библейские-учения/дети/библейские-рассказы-в-картинках/'

const BIBLE_QUESTIONS =
  'https://www.jw.org/ru/библейские-учения/вопросы/'

const KINGDOM_ARTICLE =
  'https://www.jw.org/ru/библейские-учения/вопросы/что-такое-царство-бога/'

export const games: Record<GameType, GameQuestion[]> = {
  quiz: [
    createQuestion({
      id: 'quiz-001',
      difficulty: 'easy',
      category: 'kingdom',
      ru: 'Кто является Царём Божьего Царства?',
      ua: 'Хто є Царем Божого Царства?',
      optionsRu: ['Моисей', 'Иисус Христос', 'Давид', 'Ангел Гавриил'],
      optionsUa: ['Мойсей', 'Ісус Христос', 'Давид', 'Ангел Гавриїл'],
      correct: 1,
      explanationRu:
        'Бог назначил Иисуса Христа Царём своего небесного правительства.',
      explanationUa:
        'Бог призначив Ісуса Христа Царем свого небесного уряду.',
      bibleReference: 'Матфея 28:18; Откровение 11:15',
      sourceTitle: 'Что такое Царство Бога?',
      sourceUrl: KINGDOM_ARTICLE,
    }),
    createQuestion({
      id: 'quiz-002',
      difficulty: 'easy',
      category: 'people',
      ru: 'Кто построил ковчег перед Потопом?',
      ua: 'Хто побудував ковчег перед Потопом?',
      optionsRu: ['Авраам', 'Ной', 'Моисей', 'Иаков'],
      optionsUa: ['Авраам', 'Ной', 'Мойсей', 'Яків'],
      correct: 1,
      explanationRu:
        'Ной проявил веру и послушание, построив ковчег по указанию Бога.',
      explanationUa:
        'Ной виявив віру та слухняність, побудувавши ковчег за вказівкою Бога.',
      bibleReference: 'Бытие 6:13—22',
      sourceTitle: 'У Ноя была крепкая вера',
      sourceUrl: BIBLE_STORIES,
    }),
    createQuestion({
      id: 'quiz-003',
      difficulty: 'easy',
      category: 'people',
      ru: 'Кто победил великана Голиафа?',
      ua: 'Хто переміг велетня Голіафа?',
      optionsRu: ['Самсон', 'Саул', 'Давид', 'Ионафан'],
      optionsUa: ['Самсон', 'Саул', 'Давид', 'Йонатан'],
      correct: 2,
      explanationRu:
        'Юный Давид победил Голиафа, полагаясь на помощь Иеговы.',
      explanationUa:
        'Юний Давид переміг Голіафа, покладаючись на допомогу Єгови.',
      bibleReference: '1 Самуила 17:45—50',
      sourceTitle: 'Давид действует со смелостью',
      sourceUrl: BIBLE_STORIES,
    }),
    createQuestion({
      id: 'quiz-004',
      difficulty: 'easy',
      category: 'jesus',
      ru: 'В каком городе родился Иисус?',
      ua: 'У якому місті народився Ісус?',
      optionsRu: ['Назарет', 'Иерусалим', 'Вифлеем', 'Капернаум'],
      optionsUa: ['Назарет', 'Єрусалим', 'Віфлеєм', 'Капернаум'],
      correct: 2,
      explanationRu:
        'Иисус родился в Вифлееме, как и предсказывалось в пророчестве.',
      explanationUa:
        'Ісус народився у Віфлеємі, як і передрікалося в пророцтві.',
      bibleReference: 'Михея 5:2; Матфея 2:1',
      sourceTitle: 'Рождение Иисуса',
      sourceUrl: BIBLE_QUESTIONS,
    }),
    createQuestion({
      id: 'quiz-005',
      difficulty: 'medium',
      category: 'kingdom',
      ru: 'Где находится Божье Царство?',
      ua: 'Де перебуває Боже Царство?',
      optionsRu: [
        'В сердце каждого человека',
        'На небесах',
        'В Иерусалиме',
        'На земле',
      ],
      optionsUa: [
        'У серці кожної людини',
        'На небі',
        'В Єрусалимі',
        'На землі',
      ],
      correct: 1,
      explanationRu:
        'Библия описывает Божье Царство как небесное правительство.',
      explanationUa:
        'Біблія описує Боже Царство як небесний уряд.',
      bibleReference: 'Матфея 4:17; Даниила 7:13, 14',
      sourceTitle: 'Что такое Царство Бога?',
      sourceUrl: KINGDOM_ARTICLE,
    }),
    createQuestion({
      id: 'quiz-006',
      difficulty: 'medium',
      category: 'jesus',
      ru: 'Для чего Иисус отдал свою жизнь?',
      ua: 'Для чого Ісус віддав своє життя?',
      optionsRu: [
        'Чтобы стать известным учителем',
        'Чтобы получить земную власть',
        'Чтобы дать выкуп за человечество',
        'Чтобы основать город',
      ],
      optionsUa: [
        'Щоб стати відомим учителем',
        'Щоб отримати земну владу',
        'Щоб дати викуп за людство',
        'Щоб заснувати місто',
      ],
      correct: 2,
      explanationRu:
        'Своей совершенной жизнью Иисус предоставил выкуп, открывающий людям возможность получить вечную жизнь.',
      explanationUa:
        'Своїм досконалим життям Ісус дав викуп, який відкриває людям можливість отримати вічне життя.',
      bibleReference: 'Матфея 20:28; Иоанна 3:16',
      sourceTitle: 'Почему умер Иисус?',
      sourceUrl: BIBLE_QUESTIONS,
    }),
    createQuestion({
      id: 'quiz-007',
      difficulty: 'medium',
      category: 'bible',
      ru: 'Что означает слово «воскресение»?',
      ua: 'Що означає слово «воскресіння»?',
      optionsRu: [
        'Переход в другой мир',
        'Возвращение к жизни',
        'Переселение души',
        'Сон без сновидений',
      ],
      optionsUa: [
        'Перехід в інший світ',
        'Повернення до життя',
        'Переселення душі',
        'Сон без сновидінь',
      ],
      correct: 1,
      explanationRu:
        'В Библии воскресение означает возвращение умершего человека к жизни.',
      explanationUa:
        'У Біблії воскресіння означає повернення померлої людини до життя.',
      bibleReference: '1 Коринфянам 15:12, 13',
      sourceTitle: 'Ответы на библейские вопросы',
      sourceUrl: BIBLE_QUESTIONS,
    }),
    createQuestion({
      id: 'quiz-008',
      difficulty: 'hard',
      category: 'kingdom',
      ru: 'В какой книге Библии говорится о Царстве, которое никогда не будет разрушено?',
      ua: 'У якій книзі Біблії говориться про Царство, яке ніколи не буде зруйноване?',
      optionsRu: ['Исаия', 'Даниил', 'Псалмы', 'Иона'],
      optionsUa: ['Ісая', 'Даниїл', 'Псалми', 'Йона'],
      correct: 1,
      explanationRu:
        'Во второй главе книги Даниила говорится о Божьем Царстве, которое положит конец человеческим правительствам и будет существовать вечно.',
      explanationUa:
        'У другому розділі книги Даниїла говориться про Боже Царство, яке покладе край людським урядам і існуватиме вічно.',
      bibleReference: 'Даниила 2:44',
      sourceTitle: 'Что такое Царство Бога?',
      sourceUrl: KINGDOM_ARTICLE,
    }),
    createQuestion({
      id: 'quiz-009',
      difficulty: 'hard',
      category: 'jesus',
      ru: 'Как Иисус назван в Иоанна 1:1—3?',
      ua: 'Як Ісуса названо в Івана 1:1—3?',
      optionsRu: [
        'Слово',
        'Первосвященник',
        'Пророк Илия',
        'Судья Израиля',
      ],
      optionsUa: [
        'Слово',
        'Первосвященик',
        'Пророк Ілля',
        'Суддя Ізраїлю',
      ],
      correct: 0,
      explanationRu:
        'В Евангелии от Иоанна Иисус назван Словом.',
      explanationUa:
        'В Євангелії від Івана Ісуса названо Словом.',
      bibleReference: 'Иоанна 1:1—3, 14',
      sourceTitle: 'Кто такой Иисус Христос?',
      sourceUrl: BIBLE_QUESTIONS,
    }),
    createQuestion({
      id: 'quiz-010',
      difficulty: 'hard',
      category: 'prophecy',
      ru: 'Какое обещание записано в Откровении 21:4?',
      ua: 'Яка обіцянка записана в Об’явленні 21:4?',
      optionsRu: [
        'Люди будут строить новые города',
        'Больше не будет смерти и страданий',
        'Все люди станут правителями',
        'Земля будет уничтожена',
      ],
      optionsUa: [
        'Люди будуватимуть нові міста',
        'Більше не буде смерті та страждань',
        'Усі люди стануть правителями',
        'Землю буде знищено',
      ],
      correct: 1,
      explanationRu:
        'Библия обещает, что Бог устранит смерть, скорбь, вопль и боль.',
      explanationUa:
        'Біблія обіцяє, що Бог усуне смерть, скорботу, плач і біль.',
      bibleReference: 'Откровение 21:3, 4',
      sourceTitle: 'Ответы на библейские вопросы',
      sourceUrl: BIBLE_QUESTIONS,
    }),
  ],

  puzzles: [
    createQuestion({
      id: 'puzzle-001',
      difficulty: 'easy',
      category: 'events',
      ru: 'Кто первым был создан Богом из людей?',
      ua: 'Кого Бог створив першим серед людей?',
      optionsRu: ['Ной', 'Адам', 'Авраам', 'Моисей'],
      optionsUa: ['Ной', 'Адам', 'Авраам', 'Мойсей'],
      correct: 1,
      explanationRu:
        'Согласно книге Бытие, первым человеком был Адам.',
      explanationUa:
        'Згідно з книгою Буття, першою людиною був Адам.',
      bibleReference: 'Бытие 2:7',
      sourceTitle: 'Адам и Ева стали эгоистами',
      sourceUrl: BIBLE_STORIES,
    }),
    createQuestion({
      id: 'puzzle-002',
      difficulty: 'easy',
      category: 'events',
      ru: 'Что Бог создал во второй день творения?',
      ua: 'Що Бог створив другого дня творіння?',
      optionsRu: [
        'Растительность',
        'Небесный свод',
        'Человека',
        'Рыб',
      ],
      optionsUa: [
        'Рослинність',
        'Небозвід',
        'Людину',
        'Риб',
      ],
      correct: 1,
      explanationRu:
        'Во второй день Бог создал небесный свод, отделив воды, которые были под ним, от вод над ним.',
      explanationUa:
        'Другого дня Бог створив небозвід, відділивши води, які були під ним, від вод над ним.',
      bibleReference: 'Бытие 1:6—8',
      sourceTitle: 'Библейские рассказы',
      sourceUrl: BIBLE_STORIES,
    }),
    createQuestion({
      id: 'puzzle-003',
      difficulty: 'easy',
      category: 'people',
      ru: 'Кто был отцом Исаака?',
      ua: 'Хто був батьком Ісака?',
      optionsRu: ['Иаков', 'Авраам', 'Иосиф', 'Исаия'],
      optionsUa: ['Яків', 'Авраам', 'Йосип', 'Ісая'],
      correct: 1,
      explanationRu:
        'Исаак был сыном Авраама и Сарры.',
      explanationUa:
        'Ісак був сином Авраама і Сарри.',
      bibleReference: 'Бытие 21:1—3',
      sourceTitle: 'Авраам — друг Бога',
      sourceUrl: BIBLE_STORIES,
    }),
    createQuestion({
      id: 'puzzle-004',
      difficulty: 'easy',
      category: 'people',
      ru: 'Кто была матерью Иисуса?',
      ua: 'Хто була матір’ю Ісуса?',
      optionsRu: ['Марфа', 'Мария', 'Руфь', 'Елизавета'],
      optionsUa: ['Марта', 'Марія', 'Рут', 'Єлизавета'],
      correct: 1,
      explanationRu:
        'Мария была матерью Иисуса.',
      explanationUa:
        'Марія була матір’ю Ісуса.',
      bibleReference: 'Луки 1:26—31',
      sourceTitle: 'Рождение Иисуса',
      sourceUrl: BIBLE_QUESTIONS,
    }),
    createQuestion({
      id: 'puzzle-005',
      difficulty: 'medium',
      category: 'events',
      ru: 'Какое из этих событий произошло раньше остальных?',
      ua: 'Яка з цих подій відбулася раніше за інші?',
      optionsRu: [
        'Давид победил Голиафа',
        'Ной построил ковчег',
        'Моисей вывел Израиль из Египта',
        'Иисус родился в Вифлееме',
      ],
      optionsUa: [
        'Давид переміг Голіафа',
        'Ной побудував ковчег',
        'Мойсей вивів Ізраїль з Єгипту',
        'Ісус народився у Віфлеємі',
      ],
      correct: 1,
      explanationRu:
        'История Ноя и Потопа относится к событиям, которые произошли задолго до жизни Моисея, Давида и Иисуса.',
      explanationUa:
        'Історія Ноя і Потопу стосується подій, які відбулися задовго до життя Мойсея, Давида та Ісуса.',
      bibleReference: 'Бытие 6—9',
      sourceTitle: 'У Ноя была крепкая вера',
      sourceUrl: BIBLE_STORIES,
    }),
    createQuestion({
      id: 'puzzle-006',
      difficulty: 'medium',
      category: 'people',
      ru: 'Кто из перечисленных жил раньше остальных?',
      ua: 'Хто з перелічених жив раніше за інших?',
      optionsRu: [
        'Давид',
        'Моисей',
        'Иосиф, сын Иакова',
        'Соломон',
      ],
      optionsUa: [
        'Давид',
        'Мойсей',
        'Йосип, син Якова',
        'Соломон',
      ],
      correct: 2,
      explanationRu:
        'Иосиф, сын Иакова, жил в Египте задолго до рождения Моисея.',
      explanationUa:
        'Йосип, син Якова, жив у Єгипті задовго до народження Мойсея.',
      bibleReference: 'Бытие 37—50; Исход 2:1—10',
      sourceTitle: 'Иосиф в земле Египет',
      sourceUrl: BIBLE_STORIES,
    }),
    createQuestion({
      id: 'puzzle-007',
      difficulty: 'medium',
      category: 'events',
      ru: 'Какое событие связано с переходом израильтян через Красное море?',
      ua: 'Яка подія пов’язана з переходом ізраїльтян через Червоне море?',
      optionsRu: [
        'Вход в Иерихон',
        'Исход из Египта',
        'Строительство храма',
        'Возвращение из Вавилона',
      ],
      optionsUa: [
        'Вхід до Єрихона',
        'Вихід з Єгипту',
        'Будівництво храму',
        'Повернення з Вавилону',
      ],
      correct: 1,
      explanationRu:
        'Иегова помог израильтянам выйти из Египта и пройти через Красное море.',
      explanationUa:
        'Єгова допоміг ізраїльтянам вийти з Єгипту та пройти через Червоне море.',
      bibleReference: 'Исход 14:21—31',
      sourceTitle: 'Иегова спасает израильтян',
      sourceUrl: BIBLE_STORIES,
    }),
    createQuestion({
      id: 'puzzle-008',
      difficulty: 'hard',
      category: 'events',
      ru: 'Какая последовательность событий соответствует библейскому повествованию?',
      ua: 'Яка послідовність подій відповідає біблійній розповіді?',
      optionsRu: [
        'Давид — Моисей — Ной',
        'Ной — Моисей — Давид',
        'Моисей — Давид — Ной',
        'Давид — Ной — Моисей',
      ],
      optionsUa: [
        'Давид — Мойсей — Ной',
        'Ной — Мойсей — Давид',
        'Мойсей — Давид — Ной',
        'Давид — Ной — Мойсей',
      ],
      correct: 1,
      explanationRu:
        'Сначала жил Ной, затем Моисей, а значительно позже — Давид.',
      explanationUa:
        'Спочатку жив Ной, потім Мойсей, а значно пізніше — Давид.',
      bibleReference: 'Бытие 6—9; Исход 2; 1 Самуила 16—17',
      sourceTitle: 'Библейские рассказы',
      sourceUrl: BIBLE_STORIES,
    }),
    createQuestion({
      id: 'puzzle-009',
      difficulty: 'hard',
      category: 'events',
      ru: 'Какое событие произошло после того, как израильтяне вошли в Обетованную землю?',
      ua: 'Яка подія відбулася після того, як ізраїльтяни увійшли в Обіцяну землю?',
      optionsRu: [
        'Построили ковчег',
        'Завоевали Иерихон',
        'Построили Вавилонскую башню',
        'Перешли Красное море',
      ],
      optionsUa: [
        'Побудували ковчег',
        'Завоювали Єрихон',
        'Побудували Вавилонську вежу',
        'Перейшли Червоне море',
      ],
      correct: 1,
      explanationRu:
        'После перехода через Иордан израильтяне под руководством Иисуса Навина взяли Иерихон.',
      explanationUa:
        'Після переходу через Йордан ізраїльтяни під керівництвом Ісуса Навина здобули Єрихон.',
      bibleReference: 'Иисуса Навина 3:14—17; 6:1—20',
      sourceTitle: 'Библейские рассказы',
      sourceUrl: BIBLE_STORIES,
    }),
    createQuestion({
      id: 'puzzle-010',
      difficulty: 'hard',
      category: 'people',
      ru: 'Кто был судьёй Израиля до того, как народ попросил себе царя?',
      ua: 'Хто був суддею Ізраїлю до того, як народ попросив собі царя?',
      optionsRu: ['Самуил', 'Соломон', 'Ирод', 'Неемия'],
      optionsUa: ['Самуїл', 'Соломон', 'Ірод', 'Неемія'],
      correct: 0,
      explanationRu:
        'Самуил служил судьёй и пророком. Позже народ попросил его назначить царя.',
      explanationUa:
        'Самуїл служив суддею і пророком. Пізніше народ попросив його призначити царя.',
      bibleReference: '1 Самуила 7:15; 8:4—7',
      sourceTitle: 'Самуил решил служить Иегове',
      sourceUrl: BIBLE_STORIES,
    }),
  ],

  people: [
    createQuestion({
      id: 'people-001',
      difficulty: 'easy',
      category: 'people',
      ru: 'Я построил ковчег, потому что Бог предупредил меня о Потопе. Кто я?',
      ua: 'Я побудував ковчег, бо Бог попередив мене про Потоп. Хто я?',
      optionsRu: ['Авраам', 'Ной', 'Исаак', 'Иов'],
      optionsUa: ['Авраам', 'Ной', 'Ісак', 'Йов'],
      correct: 1,
      explanationRu:
        'Ной послушался Бога и построил ковчег для спасения своей семьи и животных.',
      explanationUa:
        'Ной послухався Бога і побудував ковчег, щоб урятувати свою сім’ю та тварин.',
      bibleReference: 'Бытие 6:13—22',
      sourceTitle: 'У Ноя была крепкая вера',
      sourceUrl: BIBLE_STORIES,
    }),
    createQuestion({
      id: 'people-002',
      difficulty: 'easy',
      category: 'people',
      ru: 'Я был молодым пастухом и победил Голиафа. Кто я?',
      ua: 'Я був молодим пастухом і переміг Голіафа. Хто я?',
      optionsRu: ['Давид', 'Саул', 'Самсон', 'Ионафан'],
      optionsUa: ['Давид', 'Саул', 'Самсон', 'Йонатан'],
      correct: 0,
      explanationRu:
        'Давид доверял Иегове и не испугался великана.',
      explanationUa:
        'Давид довіряв Єгові й не злякався велетня.',
      bibleReference: '1 Самуила 17:32—50',
      sourceTitle: 'Давид действует со смелостью',
      sourceUrl: BIBLE_STORIES,
    }),
    createQuestion({
      id: 'people-003',
      difficulty: 'easy',
      category: 'people',
      ru: 'Я была верной подругой Ноемини и пришла с ней в Вифлеем. Кто я?',
      ua: 'Я була вірною подругою Ноомі та прийшла з нею до Віфлеєма. Хто я?',
      optionsRu: ['Есфирь', 'Руфь', 'Девора', 'Анна'],
      optionsUa: ['Естер', 'Рут', 'Девора', 'Анна'],
      correct: 1,
      explanationRu:
        'Руфь проявила верную любовь к Ноемини и решила служить её Богу.',
      explanationUa:
        'Рут виявила віддану любов до Ноомі та вирішила служити її Богові.',
      bibleReference: 'Руфь 1:14—17',
      sourceTitle: 'Руфь — верная подруга',
      sourceUrl: BIBLE_STORIES,
    }),
    createQuestion({
      id: 'people-004',
      difficulty: 'easy',
      category: 'people',
      ru: 'Я была матерью Иисуса. Кто я?',
      ua: 'Я була матір’ю Ісуса. Хто я?',
      optionsRu: ['Мария', 'Марфа', 'Елизавета', 'Сарра'],
      optionsUa: ['Марія', 'Марта', 'Єлизавета', 'Сарра'],
      correct: 0,
      explanationRu:
        'Мария родила Иисуса и воспитывала его вместе с Иосифом.',
      explanationUa:
        'Марія народила Ісуса і виховувала його разом з Йосипом.',
      bibleReference: 'Луки 1:26—38; 2:1—7',
      sourceTitle: 'Рождение Иисуса',
      sourceUrl: BIBLE_QUESTIONS,
    }),
    createQuestion({
      id: 'people-005',
      difficulty: 'medium',
      category: 'people',
      ru: 'Как звали трёх верных евреев, которые отказались поклониться золотому изображению?',
      ua: 'Як звали трьох вірних євреїв, які відмовилися поклонитися золотому зображенню?',
      optionsRu: [
        'Седрах, Мисах и Авденаго',
        'Пётр, Иаков и Иоанн',
        'Каин, Авель и Сиф',
        'Саул, Давид и Ионафан',
      ],
      optionsUa: [
        'Седрах, Мисах та Авденаго',
        'Петро, Яків та Іван',
        'Каїн, Авель та Сиф',
        'Саул, Давид та Йонатан',
      ],
      correct: 0,
      explanationRu:
        'Три друга Даниила отказались поклоняться золотому изображению, потому что хотели оставаться верными Богу.',
      explanationUa:
        'Троє друзів Даниїла відмовилися поклонятися золотому зображенню, бо хотіли залишатися вірними Богові.',
      bibleReference: 'Даниил 3:1—18',
      sourceTitle: 'Даниил слушается Иегову',
      sourceUrl: BIBLE_STORIES,
    }),
    createQuestion({
      id: 'people-006',
      difficulty: 'medium',
      category: 'people',
      ru: 'Я попросил у Бога мудрости, а не богатства. Кто я?',
      ua: 'Я попросив у Бога мудрості, а не багатства. Хто я?',
      optionsRu: ['Саул', 'Соломон', 'Самсон', 'Иов'],
      optionsUa: ['Саул', 'Соломон', 'Самсон', 'Йов'],
      correct: 1,
      explanationRu:
        'Соломон попросил мудрости, чтобы хорошо руководить народом.',
      explanationUa:
        'Соломон попросив мудрості, щоб добре керувати народом.',
      bibleReference: '1 Царей 3:5—12',
      sourceTitle: 'Иегова даёт Соломону мудрость',
      sourceUrl: BIBLE_STORIES,
    }),
    createQuestion({
      id: 'people-007',
      difficulty: 'medium',
      category: 'people',
      ru: 'Я оказался в большой рыбе после того, как попытался убежать от своего задания. Кто я?',
      ua: 'Я опинився у великій рибі після того, як спробував утекти від свого завдання. Хто я?',
      optionsRu: ['Илия', 'Иона', 'Исаия', 'Иеремия'],
      optionsUa: ['Ілля', 'Йона', 'Ісая', 'Єремія'],
      correct: 1,
      explanationRu:
        'Иона пытался избежать поручения Бога, но позже выполнил его.',
      explanationUa:
        'Йона намагався уникнути доручення Бога, але згодом виконав його.',
      bibleReference: 'Иона 1:1—3; 2:1, 10; 3:1—3',
      sourceTitle: 'Книга Ионы',
      sourceUrl: BIBLE_STORIES,
    }),
    createQuestion({
      id: 'people-008',
      difficulty: 'hard',
      category: 'people',
      ru: 'Я была израильтянкой, стала царицей Персии и помогла своему народу. Кто я?',
      ua: 'Я була ізраїльтянкою, стала царицею Персії та допомогла своєму народові. Хто я?',
      optionsRu: ['Руфь', 'Есфирь', 'Девора', 'Мариам'],
      optionsUa: ['Рут', 'Естер', 'Девора', 'Міріам'],
      correct: 1,
      explanationRu:
        'Есфирь проявила смелость и обратилась к царю, чтобы защитить свой народ.',
      explanationUa:
        'Естер виявила сміливість і звернулася до царя, щоб захистити свій народ.',
      bibleReference: 'Есфирь 2:17; 7:3—6',
      sourceTitle: 'Книга Есфирь',
      sourceUrl: BIBLE_STORIES,
    }),
    createQuestion({
      id: 'people-009',
      difficulty: 'hard',
      category: 'people',
      ru: 'Я был учеником Иисуса и раньше работал сборщиком налогов. Кто я?',
      ua: 'Я був учнем Ісуса і раніше працював збирачем податків. Хто я?',
      optionsRu: ['Пётр', 'Матфей', 'Иоанн', 'Фома'],
      optionsUa: ['Петро', 'Матвій', 'Іван', 'Фома'],
      correct: 1,
      explanationRu:
        'Матфей был сборщиком налогов, когда Иисус пригласил его стать учеником.',
      explanationUa:
        'Матвій був збирачем податків, коли Ісус запросив його стати учнем.',
      bibleReference: 'Матфея 9:9',
      sourceTitle: 'Евангелие от Матфея',
      sourceUrl: BIBLE_QUESTIONS,
    }),
    createQuestion({
      id: 'people-010',
      difficulty: 'hard',
      category: 'people',
      ru: 'Я был священником и наставником Самуила, когда тот был ещё ребёнком. Кто я?',
      ua: 'Я був священиком і наставником Самуїла, коли той був ще дитиною. Хто я?',
      optionsRu: ['Аарон', 'Илий', 'Садок', 'Захария'],
      optionsUa: ['Аарон', 'Ілій', 'Садок', 'Захарія'],
      correct: 1,
      explanationRu:
        'Илий служил священником и наставлял Самуила, который рос при священном шатре.',
      explanationUa:
        'Ілій служив священиком і наставляв Самуїла, який зростав при святому наметі.',
      bibleReference: '1 Самуила 1:24—28; 2:11',
      sourceTitle: 'Самуил решил служить Иегове',
      sourceUrl: BIBLE_STORIES,
    }),
  ],
}

/**
 * Формирует ключ для хранения использованных вопросов.
 * Для каждого типа игры и уровня сложности ведётся отдельный список.
 */
function getStorageKey(
  gameType: GameType,
  difficulty: Difficulty,
): string {
  return `biblequiz_seen_${gameType}_${difficulty}`
}

/**
 * Безопасно читает список использованных ID.
 * Если данные повреждены или браузер запрещает доступ,
 * возвращает пустой список.
 */
function readSeenQuestions(key: string): string[] {
  if (typeof window === 'undefined') {
    return []
  }

  try {
    const saved = window.localStorage.getItem(key)

    if (!saved) {
      return []
    }

    const parsed: unknown = JSON.parse(saved)

    if (!Array.isArray(parsed)) {
      return []
    }

    return [
      ...new Set(
        parsed.filter(
          (id): id is string => typeof id === 'string',
        ),
      ),
    ]
  } catch {
    return []
  }
}

/**
 * Возвращает количество ещё не использованных вопросов.
 *
 * Если все вопросы уровня уже использованы,
 * возвращает размер следующего цикла.
 */
export function getAvailableQuestionCount(
  pool: GameQuestion[],
  difficulty: Difficulty,
  gameType: GameType,
): number {
  const filtered = pool.filter(
    (question) => question.difficulty === difficulty,
  )

  if (filtered.length === 0) {
    return 0
  }

  if (typeof window === 'undefined') {
    return filtered.length
  }

  const storageKey = getStorageKey(gameType, difficulty)
  const seen = new Set(readSeenQuestions(storageKey))

  const remaining = filtered.filter(
    (question) => !seen.has(question.id),
  ).length

  return remaining > 0 ? remaining : filtered.length
}

/**
 * Выбирает случайные вопросы нужной сложности.
 *
 * ВАЖНО:
 * Эта функция НЕ отмечает выбранные вопросы использованными.
 * Вопрос записывается в историю только после ответа игрока
 * или после окончания времени.
 */
export function getRandomQuestions(
  pool: GameQuestion[],
  difficulty: Difficulty,
  gameType: GameType,
  count = 10,
): GameQuestion[] {
  const filtered = pool.filter(
    (question) => question.difficulty === difficulty,
  )

  if (filtered.length === 0 || count <= 0) {
    return []
  }

  const storageKey = getStorageKey(gameType, difficulty)
  let seen = readSeenQuestions(storageKey)

  const seenSet = new Set(seen)

  let available = filtered.filter(
    (question) => !seenSet.has(question.id),
  )

  // Новый цикл начинается только тогда,
  // когда игрок использовал все вопросы этого уровня.
  if (available.length === 0) {
    seen = []
    available = [...filtered]

    // Сбрасываем старый цикл.
    // Выбранные вопросы будут записаны позднее,
    // когда игрок действительно ответит на них.
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify([]))
      } catch {
        // Игра продолжит работать без сохранения истории.
      }
    }
  }

  // Перемешивание Фишера — Йетса.
  const shuffled = [...available]

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))

    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }

  // Если вопросов меньше десяти, используем все оставшиеся.
  return shuffled.slice(0, Math.min(count, shuffled.length))
}

/**
 * Отмечает один вопрос как использованный.
 *
 * Вызывается из App.tsx после ответа игрока
 * или после окончания времени на вопрос.
 */
export function markQuestionAsSeen(
  gameType: GameType,
  difficulty: Difficulty,
  questionId: string,
): void {
  if (typeof window === 'undefined' || !questionId) {
    return
  }

  const storageKey = getStorageKey(gameType, difficulty)

  try {
    const seen = readSeenQuestions(storageKey)

    if (seen.includes(questionId)) {
      return
    }

    const updatedSeen = [...seen, questionId]

    window.localStorage.setItem(
      storageKey,
      JSON.stringify(updatedSeen),
    )
  } catch {
    // Если браузер запрещает сохранение,
    // игра всё равно продолжит работать.
  }
}