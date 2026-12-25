import shapes from './data/map.json'
import type { Question } from './lib/quiz'
import { PREFECTURE, regionOf, type Region } from './lib/regions'

const viewBox = (r: Region) => `${r.x} ${r.y} ${r.w} ${r.h}`

export function PlaceMap({ question }: { question: Question }) {
  const region = regionOf(question.city)
  // 目印の大きさは、どの範囲を映していても見た目が同じになるようにする
  const unit = Math.max(region.w, region.h) / 100

  return (
    <figure className="map">
      <svg
        className="map-main"
        viewBox={viewBox(region)}
        role="img"
        aria-label={`${region.label}の地図。${question.city}の${question.name}の位置に目印があります。`}
      >
        {shapes.map((s) => (
          <path key={s.city} d={s.d} className={s.city === question.city ? 'land here' : 'land'} />
        ))}
        <g transform={`translate(${question.x} ${question.y}) scale(${unit})`}>
          {!question.whole && <circle className="pulse" r="3" />}
          <path className="pin" d="M0 0C-1-2.4-3.2-4-3.2-6.6a3.2 3.2 0 0 1 6.4 0C3.2-4 1-2.4 0 0Z" />
          <circle className="pin-hole" cy="-6.6" r="1.2" />
        </g>
      </svg>
      <svg className="map-overview" viewBox={viewBox(PREFECTURE)} aria-hidden="true">
        {shapes.map((s) => (
          <path key={s.city} d={s.d} className="land" />
        ))}
        <rect className="frame" x={region.x} y={region.y} width={region.w} height={region.h} />
      </svg>
      <figcaption>
        <span>
          {region.label}
          <small>（下は沖縄県全体。枠が上の地図の範囲）</small>
        </span>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${question.whole ? encodeURIComponent('沖縄県' + question.city) : `${question.lat},${question.lng}`}`}
          target="_blank"
          rel="noreferrer"
        >
          Googleマップで見る
        </a>
      </figcaption>
    </figure>
  )
}
