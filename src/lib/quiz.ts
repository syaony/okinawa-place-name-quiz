import data from '../data/questions.json'

export type Question = {
  id: string
  name: string
  /** 出題時に添える所在地。同じ漢字でも場所によって読みが違うため必要 */
  area: string
  city: string
  reading: string
  accept: string[]
  lat: number
  lng: number
  x: number
  y: number
  /** 市町村そのものを出題しているか */
  whole: boolean
}

export type Answer = {
  question: Question
  /** 「分からない」を選んだときは null */
  input: string | null
  correct: boolean
}

export const QUIZ_LENGTH = 10
export const questions: Question[] = data

const VOWELS: [vowel: string, kana: string][] = [
  ['あ', 'あかさたなはまやらわがざだばぱ'],
  ['い', 'いきしちにひみりぎじびぴ'],
  ['う', 'うくすつぬふむゆるぐずぶぷ'],
  ['え', 'えけせてねへめれげぜでべぺ'],
  ['お', 'おこそとのほもよろをごぞどぼぽ'],
]
const vowelOf = (kana: string) => VOWELS.find(([, list]) => list.includes(kana))?.[0]

/** 全角半角、カタカナ、空白、中黒の違いをなくす */
const toHiragana = (text: string) =>
  text
    .normalize('NFKC')
    .replace(/[\s・]/g, '')
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))

/** ひらがな・カタカナだけで書かれているか */
export const isKana = (text: string) => /^[ぁ-ゖー]+$/.test(toHiragana(text))

/** 読みが同じになる表記ゆれ(小書き、ぢ/じ、長音)をそろえる */
export function normalize(text: string): string {
  const small = 'ぁぃぅぇぉゃゅょっゎゕゖ'
  const large = 'あいうえおやゆよつわかけ'
  const chars = [...toHiragana(text)].map((c) => {
    if (c === 'ぢ') return 'じ'
    if (c === 'づ') return 'ず'
    const i = small.indexOf(c)
    return i >= 0 ? large[i] : c
  })
  let result = ''
  for (const c of chars) {
    const previous = vowelOf(result.slice(-1))
    if (c === 'ー') result += previous === 'お' ? 'う' : previous === 'え' ? 'い' : (previous ?? '')
    else if (c === 'お' && previous === 'お') result += 'う'
    else if (c === 'え' && previous === 'え') result += 'い'
    else result += c
  }
  return result
}

export function isCorrect(question: Question, input: string): boolean {
  const answer = normalize(input)
  return question.accept.some((reading) => normalize(reading) === answer)
}

export function pickQuestions(count = QUIZ_LENGTH, random = Math.random): Question[] {
  const pool = [...questions]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, count)
}
