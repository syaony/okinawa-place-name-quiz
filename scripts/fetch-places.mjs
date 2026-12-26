// japanese-addresses-v2 の API から地名の位置を取得し、scripts/source/places.tsv を更新する。
// 読み(kana)は日本郵便のデータのまま変えない。実行: npm run data:fetch
import { readFileSync, writeFileSync } from 'node:fs'

const API = 'https://japanese-addresses-v2.geoloniamaps.com/api/ja/沖縄県'
const file = new URL('./source/places.tsv', import.meta.url)
const rows = readFileSync(file, 'utf8').trim().split('\n').slice(1).map((line) => line.split('\t'))

// 「字安謝」「城辺字保良」のような「字」は、郵便番号データにはない
const plain = (name) => name.replace(/^(佐敷|知念|玉城|大里|城辺|平良|上野|下地|伊良部)?字/, '$1')

const points = new Map()
const add = (key, point) => points.set(key, [...(points.get(key) ?? []), point])

// 大字に代表点がないときは、その大字の全地番の中央値を位置とする(宮古島市の地名が該当)
const median = (values) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)]
async function centerOfParcels(city, { start, length }) {
  const response = await fetch(`${API}/${encodeURIComponent(city + '-地番')}.txt`, {
    headers: { Range: `bytes=${start}-${start + length - 1}` },
  })
  if (response.status !== 206) throw new Error(`${city}の地番: HTTP ${response.status}`)
  const [, header, ...body] = (await response.text()).trim().split('\n')
  if (header !== 'prc_num1,prc_num2,prc_num3,lng,lat') throw new Error(`${city}の地番: 形式が違います`)
  const parcels = body.map((line) => line.split(',')).filter((row) => row[3] && row[4])
  if (!parcels.length) return undefined
  return [median(parcels.map((row) => Number(row[3]))), median(parcels.map((row) => Number(row[4])))]
}

const names = new Set(rows.map(([city, name]) => city + name))
const cities = [...new Set(rows.map(([city]) => city))]
for (const city of cities) {
  const response = await fetch(`${API}/${encodeURIComponent(city)}.json`)
  if (!response.ok) throw new Error(`${city}: HTTP ${response.status}`)
  const { data } = await response.json()
  for (const { oaza_cho, koaza, point, csv_ranges } of data) {
    if (!oaza_cho || koaza) continue
    const key = city + plain(oaza_cho)
    if (point) add(key, point)
    else if (names.has(key) && csv_ranges?.地番) {
      const center = await centerOfParcels(city, csv_ranges.地番)
      if (center) add(key, center)
    }
  }
}

// 丁目ごとに分かれている地名は、丁目の平均をとる
const mean = (list, i) => (list.reduce((sum, p) => sum + p[i], 0) / list.length).toFixed(5)
const missing = []
const lines = rows.flatMap(([city, name, kana]) => {
  const list = points.get(city + name)
  if (!list) {
    missing.push(city + name)
    return []
  }
  return [[city, name, kana, mean(list, 1), mean(list, 0)].join('\t')]
})
// 行を消すと次回から取り直せなくなるため、欠けがあれば書き込まずに止める
if (missing.length) throw new Error(`v2 に位置がない地名: ${missing.join('、')}`)
writeFileSync(file, ['city\tname\tkana\tlat\tlng', ...lines].join('\n') + '\n')
console.log(`${lines.length}件を更新`)
