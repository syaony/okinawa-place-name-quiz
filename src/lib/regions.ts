/** 地図に映す範囲。単位は map.json と同じ平面座標(約1km) */
export type Region = { label: string; x: number; y: number; w: number; h: number }

const MAIN: Region = { label: '沖縄本島', x: -20, y: -80, w: 90, h: 98 }
const WEST: Region = { label: '本島の西の島々', x: -108, y: -56, w: 116, h: 78 }
const NORTH: Region = { label: '本島の北の島々', x: -16, y: -110, w: 84, h: 78 }
const MIYAKO: Region = { label: '宮古諸島', x: -315, y: 134, w: 98, h: 50 }
const YAEYAMA: Region = { label: '八重山諸島', x: -412, y: 172, w: 90, h: 76 }

export const PREFECTURE: Region = { label: '沖縄県全体', x: -490, y: -118, w: 870, h: 376 }

const BY_CITY: Record<string, Region> = {
  渡嘉敷村: WEST,
  座間味村: WEST,
  粟国村: WEST,
  渡名喜村: WEST,
  久米島町: WEST,
  伊平屋村: NORTH,
  伊是名村: NORTH,
  宮古島市: MIYAKO,
  多良間村: MIYAKO,
  石垣市: YAEYAMA,
  竹富町: YAEYAMA,
}

export const regionOf = (city: string): Region => BY_CITY[city] ?? MAIN
