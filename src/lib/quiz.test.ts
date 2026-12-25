import { describe, expect, it } from 'vitest'
import shapes from '../data/map.json'
import { isCorrect, isKana, normalize, pickQuestions, questions } from './quiz'
import { regionOf } from './regions'

const find = (id: string) => questions.find((q) => q.id === id)!

describe('回答の判定', () => {
  it('ひらがな、カタカナ、半角カナのどれでも正解になる', () => {
    const q = find('浦添市勢理客')
    for (const input of ['じっちゃく', 'ジッチャク', 'ｼﾞｯﾁｬｸ', ' じっちゃく ']) {
      expect(isCorrect(q, input), input).toBe(true)
    }
    expect(isCorrect(q, 'せりきゃく')).toBe(false)
    expect(isCorrect(q, '')).toBe(false)
  })

  it('長音などの表記ゆれを許す', () => {
    expect(normalize('おーざと')).toBe(normalize('おおざと'))
    expect(normalize('とーばる')).toBe(normalize('とうばる'))
    expect(isCorrect(find('名護市為又'), 'びーまた')).toBe(true)
  })

  it('市町村名は「市」「町」「村」の読みを省いてもよい', () => {
    const q = find('中頭郡北谷町')
    expect(isCorrect(q, 'ちゃたん')).toBe(true)
    expect(isCorrect(q, 'ちゃたんちょう')).toBe(true)
  })

  it('漢字やローマ字は、かなではないと判定する', () => {
    expect(isKana('じっちゃく')).toBe(true)
    expect(isKana('勢理客')).toBe(false)
    expect(isKana('jicchaku')).toBe(false)
  })
})

describe('出題', () => {
  it('重複のない10問を選ぶ', () => {
    for (let i = 0; i < 50; i++) {
      const ids = pickQuestions().map((q) => q.id)
      expect(new Set(ids).size).toBe(10)
    }
  })
})

describe('問題データ', () => {
  const cities = new Set(shapes.map((s) => s.city))
  it.each(questions.map((q) => [q.id, q] as const))('%s', (_, q) => {
    expect(isKana(q.reading)).toBe(true)
    expect(isCorrect(q, q.reading)).toBe(true)
    expect(cities.has(q.city)).toBe(true)
    // 目印が地図の表示範囲に収まっている
    const r = regionOf(q.city)
    expect(q.x).toBeGreaterThan(r.x)
    expect(q.x).toBeLessThan(r.x + r.w)
    expect(q.y).toBeGreaterThan(r.y)
    expect(q.y).toBeLessThan(r.y + r.h)
  })
})
