import { useEffect, useRef, useState, type FormEvent } from 'react'
import { isCorrect, isKana, pickQuestions, QUIZ_LENGTH, type Answer, type Question } from './lib/quiz'
import { PlaceMap } from './PlaceMap'

type Phase = 'start' | 'quiz' | 'result'

export function App() {
  const [phase, setPhase] = useState<Phase>('start')
  const [quiz, setQuiz] = useState<Question[]>([])
  const [answers, setAnswers] = useState<Answer[]>([])

  const start = () => {
    setQuiz(pickQuestions())
    setAnswers([])
    setPhase('quiz')
  }

  return (
    <div className="page">
      {phase === 'start' && <Start onStart={start} />}
      {phase === 'quiz' && (
        <Quiz
          quiz={quiz}
          answers={answers}
          onAnswer={(answer) => setAnswers((list) => [...list, answer])}
          onFinish={() => setPhase('result')}
        />
      )}
      {phase === 'result' && <Result answers={answers} onRestart={start} />}
      <footer>
        <p>
          読みは日本郵便の郵便番号データにもとづきます。地元での呼び方とは異なる場合があります。
        </p>
        <p>
          位置：
          <a href="https://github.com/geolonia/japanese-addresses-v2">Geolonia 住所データ v2</a>（
          <a href="https://creativecommons.org/licenses/by/4.0/deed.ja">CC BY 4.0</a>
          ）を加工して作成。地図：
          <a href="https://nlftp.mlit.go.jp/ksj/">国土数値情報（行政区域データ）</a>
          （国土交通省）を加工した
          <a href="https://github.com/smartnews-smri/japan-topography">スマートニュース メディア研究所のデータ</a>
          を使用。
        </p>
      </footer>
    </div>
  )
}

function Start({ onStart }: { onStart: () => void }) {
  return (
    <main className="start">
      <p className="sample" aria-hidden="true">
        勢理客
      </p>
      <h1>沖縄の地名、読めますか？</h1>
      <p>
        漢字で出る地名の読みを、ひらがなで答えてください。全{QUIZ_LENGTH}
        問です。答えるたびに、正解と場所がわかります。
      </p>
      <button className="primary" onClick={onStart} autoFocus>
        はじめる
      </button>
    </main>
  )
}

type QuizProps = {
  quiz: Question[]
  answers: Answer[]
  onAnswer: (answer: Answer) => void
  onFinish: () => void
}

function Quiz({ quiz, answers, onAnswer, onFinish }: QuizProps) {
  const [index, setIndex] = useState(0)
  const question = quiz[index]
  const answer = answers[index]
  const isLast = index === quiz.length - 1

  return (
    <main className="quiz">
      <div className="progress">
        <span>
          {index + 1} / {quiz.length}問目
        </span>
        <ol aria-hidden="true">
          {quiz.map((q, i) => (
            <li key={q.id} className={mark(answers[i], i === index)} />
          ))}
        </ol>
      </div>

      <div className="prompt">
        <p className="area">{question.area}</p>
        <h1 className={question.name.length > 4 ? 'name long' : 'name'}>{question.name}</h1>
      </div>

      {answer ? (
        <Reveal
          answer={answer}
          nextLabel={isLast ? '結果を見る' : '次の問題へ'}
          onNext={() => (isLast ? onFinish() : setIndex(index + 1))}
        />
      ) : (
        <AnswerForm key={question.id} question={question} onAnswer={onAnswer} />
      )}
    </main>
  )
}

const mark = (answer: Answer | undefined, current: boolean) =>
  answer ? (answer.correct ? 'ok' : 'ng') : current ? 'current' : ''

function AnswerForm({ question, onAnswer }: { question: Question; onAnswer: (a: Answer) => void }) {
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  const field = useRef<HTMLInputElement>(null)

  useEffect(() => field.current?.focus(), [])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const text = input.trim()
    if (!isKana(text)) {
      setError(text ? 'ひらがなかカタカナで入力してください。' : '読みを入力してください。')
      field.current?.focus()
      return
    }
    onAnswer({ question, input: text, correct: isCorrect(question, text) })
  }

  return (
    <form className="answer" onSubmit={submit}>
      <label htmlFor="reading">読みをひらがなで入力</label>
      <input
        id="reading"
        ref={field}
        value={input}
        onChange={(e) => {
          setInput(e.target.value)
          setError('')
        }}
        lang="ja"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="done"
        maxLength={30}
        aria-invalid={error !== ''}
        aria-describedby="reading-error"
      />
      <p id="reading-error" className="error" role="alert">
        {error}
      </p>
      <div className="actions">
        <button type="submit" className="primary">
          答える
        </button>
        <button type="button" onClick={() => onAnswer({ question, input: null, correct: false })}>
          分からない
        </button>
      </div>
    </form>
  )
}

function Reveal({ answer, nextLabel, onNext }: { answer: Answer; nextLabel: string; onNext: () => void }) {
  const { question, input, correct } = answer
  const next = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    window.scrollTo({ top: 0 })
    next.current?.focus({ preventScroll: true })
  }, [])

  return (
    <section className="reveal">
      <div role="status" className={correct ? 'verdict ok' : 'verdict ng'}>
        <p className="judge">{correct ? '正解！' : input === null ? '正解はこちら' : '残念！'}</p>
        <p className="reading">{question.reading}</p>
        {input !== null && !correct && <p className="yours">あなたの答え：{input}</p>}
      </div>
      <button ref={next} className="primary" onClick={onNext}>
        {nextLabel}
      </button>
      <PlaceMap question={question} />
    </section>
  )
}

const comment = (score: number) => {
  if (score === QUIZ_LENGTH) return '全問正解です。お見事！'
  if (score >= 7) return 'かなりの沖縄通です。'
  if (score >= 4) return 'なかなかの健闘です。'
  return '沖縄の地名は手ごわいですね。もう一度どうぞ。'
}

function Result({ answers, onRestart }: { answers: Answer[]; onRestart: () => void }) {
  const score = answers.filter((a) => a.correct).length
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    window.scrollTo({ top: 0 })
    heading.current?.focus({ preventScroll: true })
  }, [])

  return (
    <main className="result">
      <h1 ref={heading} tabIndex={-1}>
        結果
      </h1>
      <p className="score">
        <strong>{score}</strong> / {answers.length}問正解
      </p>
      <p>{comment(score)}</p>
      <button className="primary" onClick={onRestart}>
        もう一度挑戦する
      </button>
      <ol className="review">
        {answers.map(({ question, input, correct }) => (
          <li key={question.id} className={correct ? 'ok' : 'ng'}>
            <span className="mark" role="img" aria-label={correct ? '正解' : '不正解'}>
              {correct ? '○' : '×'}
            </span>
            <span className="review-name">
              {question.name}
              <small>{question.whole ? '市町村' : question.area}</small>
            </span>
            <span className="review-reading">
              {question.reading}
              {!correct && <small>{input === null ? '分からない' : `答え：${input}`}</small>}
            </span>
          </li>
        ))}
      </ol>
    </main>
  )
}
