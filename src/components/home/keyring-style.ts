export interface Metal {
  id: string
  label: string
  light: string
  mid: string
  deep: string
}

export interface Strap {
  id: string
  label: string
  colour: string
}

export const METALS: readonly [Metal, ...Metal[]] = [
  { id: 'steel', label: 'Steel', light: '#f4f6f8', mid: '#a3aab2', deep: '#4d535a' },
  { id: 'brass', label: 'Brass', light: '#fff0c2', mid: '#c79a3f', deep: '#6b4a12' },
  { id: 'copper', label: 'Copper', light: '#ffe0cc', mid: '#c1744a', deep: '#5e2c14' },
  { id: 'black', label: 'Black', light: '#8b9198', mid: '#3c4147', deep: '#15171a' },
]

export const STRAPS: readonly [Strap, ...Strap[]] = [
  { id: 'graphite', label: 'Graphite', colour: '#2a2e33' },
  { id: 'oxblood', label: 'Oxblood', colour: '#6e2430' },
  { id: 'forest', label: 'Forest', colour: '#234a37' },
  { id: 'navy', label: 'Navy', colour: '#253b66' },
  { id: 'tan', label: 'Tan', colour: '#96673a' },
  { id: 'plum', label: 'Plum', colour: '#553163' },
]

export const metalFor = (id: string | undefined) => METALS.find((metal) => metal.id === id) ?? METALS[0]
export const strapFor = (id: string | undefined) => STRAPS.find((strap) => strap.id === id) ?? STRAPS[0]
