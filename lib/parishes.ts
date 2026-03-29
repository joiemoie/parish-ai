import fs from 'fs'
import path from 'path'

export interface MassTime {
  day: string
  time: string
  language: string
  notes?: string
}

export interface Parish {
  name: string
  website: string | null
  address: string | null
  city: string | null
  zip: string | null
  phone: string | null
  mass_times: MassTime[]
  languages: string[]
  confession_times: string[]
  livestream_url: string | null
  lat?: number | null
  lng?: number | null
}

export function getParishes(): Parish[] {
  const enrichedPath = path.join(process.cwd(), 'data', 'parishes_enriched.json')
  const basicPath = path.join(process.cwd(), 'data', 'parishes.json')

  const filePath = fs.existsSync(enrichedPath) ? enrichedPath : basicPath
  const raw = fs.readFileSync(filePath, 'utf-8')
  const data = JSON.parse(raw)

  return data.map((p: Partial<Parish>) => ({
    mass_times: [],
    languages: [],
    confession_times: [],
    livestream_url: null,
    ...p,
  }))
}
