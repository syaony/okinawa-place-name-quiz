// scripts/source/ の元データから、アプリが読み込む JSON を作る。
// 実行: npm run data
import { readFileSync, writeFileSync } from 'node:fs'
import { feature } from 'topojson-client'

const read = (name) => readFileSync(new URL(`./source/${name}`, import.meta.url), 'utf8')
const rows = (name) => read(name).trim().split('\n').slice(1).map((line) => line.split('\t'))
const write = (name, data) =>
  writeFileSync(new URL(`../src/data/${name}`, import.meta.url), JSON.stringify(data) + '\n')

const toHiragana = (s) =>
  s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
const shortCity = (city) => city.replace(/^.+?郡/, '')

// 経緯度を、沖縄付近で縦横比が崩れない平面座標(単位は約1km)に直す
const KM = 111.2
const round = (n) => Math.round(n * 100) / 100
const project = (lng, lat) => [
  round((lng - 127.7) * KM * Math.cos((26.2 * Math.PI) / 180)),
  round((26.2 - lat) * KM),
]

const cityKana = new Map(rows('cities.tsv'))
const places = rows('places.tsv').map(([city, name, kana, lat, lng]) => ({
  city, name, kana: toHiragana(kana), lat: Number(lat), lng: Number(lng),
}))

// 市町村の形
const topo = JSON.parse(read('municipalities.topo.json'))
const shapes = new Map()
for (const f of feature(topo, Object.values(topo.objects)[0]).features) {
  if (!f.geometry) continue
  const { N03_003, N03_004 } = f.properties
  const city = shortCity((N03_003 ?? '') + N03_004)
  const polygons = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
  const d = polygons
    .flat()
    .map((ring) => 'M' + ring.slice(0, -1).map(([x, y]) => project(x, y).join(',')).join('L') + 'Z')
    .join('')
  shapes.set(city, (shapes.get(city) ?? '') + d)
}

const questions = read('quiz.txt')
  .split('\n')
  .filter((line) => line && !line.startsWith('#'))
  .map((line) => {
    const [city, name = '', prefix = '', also = ''] = line.split('|')
    if (!cityKana.has(city)) throw new Error(`市町村が見つかりません: ${line}`)
    if (!shapes.has(shortCity(city))) throw new Error(`地図に市町村がありません: ${line}`)
    const extra = also ? also.split(',') : []

    if (!name) {
      const county = city.match(/^.+?郡/)?.[0]
      const countyKana = { 国頭郡: 'クニガミグン', 中頭郡: 'ナカガミグン', 島尻郡: 'シマジリグン' }[county] ?? ''
      const full = cityKana.get(city)
      if (!full.startsWith(countyKana)) throw new Error(`郡の読みが合いません: ${line}`)
      const reading = toHiragana(full.slice(countyKana.length))
      const inCity = places.filter((p) => p.city === city)
      const all = inCity.length ? inCity : null
      const mean = (key) => all.reduce((sum, p) => sum + p[key], 0) / all.length
      const at = all ? { lat: mean('lat'), lng: mean('lng') } : { lat: 26.3725, lng: 127.1411 }
      const stem = reading.replace(/(し|ちょう|そん)$/, '')
      const [x, y] = project(at.lng, at.lat)
      return {
        id: city, name: shortCity(city), area: '市町村の名前', city: shortCity(city), reading,
        accept: [reading, stem, ...extra], lat: round(at.lat), lng: round(at.lng), x, y, whole: true,
      }
    }

    const place = places.find((p) => p.city === city && p.name === name)
    if (!place) throw new Error(`地名が見つかりません: ${line}`)
    let reading = place.kana
    if (prefix) {
      const prefixKana = { 与那城: 'よなしろ', 勝連: 'かつれん', 玉城: 'たまぐすく', 知念: 'ちねん', 佐敷: 'さしき', 城辺: 'ぐすくべ', 平良: 'ひらら' }[prefix]
      if (!prefixKana || !reading.startsWith(prefixKana)) throw new Error(`接頭辞の読みが合いません: ${line}`)
      reading = reading.slice(prefixKana.length)
    }
    const accept = [reading, ...extra]
    if (prefix) accept.push(place.kana)
    if (reading.startsWith('しゅり')) accept.push(reading.slice(3))
    if (name.endsWith('町')) accept.push(...accept.map((r) => r.replace(/ちょう$/, '')))
    const [x, y] = project(place.lng, place.lat)
    return {
      id: city + name, name: name.slice(prefix.length), area: shortCity(city) + prefix,
      city: shortCity(city), reading, accept: [...new Set(accept)],
      lat: place.lat, lng: place.lng, x, y, whole: false,
    }
  })

if (new Set(questions.map((q) => q.id)).size !== questions.length) throw new Error('問題が重複しています')
write('questions.json', questions)
write('map.json', [...shapes].map(([city, d]) => ({ city, d })))
console.log(`${questions.length}問 / ${shapes.size}市町村`)
for (const q of questions) console.log(q.area, q.name, q.reading, q.accept.slice(1).join(','), q.lat, q.lng)
