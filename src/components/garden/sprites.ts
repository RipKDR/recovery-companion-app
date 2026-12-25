/** Pictures as rows of letters, one letter a cell. A dot is empty. */
export interface Sprite {
  rows: readonly string[]
  colours: Readonly<Record<string, string>>
}

const G = '#2f7a48', L = '#63a85a', K = '#1c1b1f'

/** One plant for each keytag, in the tag's own colour. */
export const PLANTS: Record<string, Sprite & { name: string }> = {
  welcome: { name: 'Paper daisy', rows: ['.W.', 'WYW', '.W.', '.G.', 'LG.', '.G.'], colours: { W: '#f6f3ea', Y: '#efb93a', G, L } },
  '30d': { name: 'Grevillea', rows: ['O.O.O', '.ORO.', 'O.R.O', '..G..', 'L.G.L', '.LGL.'], colours: { O: '#f58a45', R: '#d9551c', G, L } },
  '60d': { name: 'Tree fern', rows: ['.LL.LL.', 'L.LLL.L', 'L.LGL.L', '..LGL..', '...B...', '...B...', '...B...'], colours: { L: '#3fae67', G, B: '#6d4b32' } },
  '90d': { name: 'Waratah', rows: ['..R..', '.RPR.', 'RPRPR', 'DRRRD', '.LGL.', '..G..', '..G..'], colours: { R: '#d6402f', P: '#f0705c', D: '#9d2419', G, L } },
  '6m': { name: 'Bluebells', rows: ['..B..', '.BGB.', 'BCGCB', '.B.GB', '..G.C', 'L.G..', '.LG..'], colours: { B: '#3f7fe8', C: '#7fb0ff', G, L } },
  '9m': { name: 'Wattle', rows: ['.YY.YY.', 'YZYYYZY', '.YYZYY.', 'Y.LGY.Y', '..LG...', '...GL..', '...G...'], colours: { Y: '#f2c230', Z: '#ffe07a', G, L } },
  '1y': { name: 'Glow mushrooms', rows: ['..HHH..', '.HGHGH.', 'HHHHHHH', '..WWW..', '..WWW.H', 'HH.W.HH', '.W.W..W'], colours: { H: '#c9f59a', G: '#8fd457', W: '#eef8df' } },
  '18m': { name: 'Silver gum', rows: ['.SS.S..', 'SDSSDS.', '.SSDSSS', '..SWS..', '...W.S.', '..WW...', '...W...', '...W...'], colours: { S: '#aab7b4', D: '#7f8e8c', W: '#ddd6ca' } },
  years: { name: 'Kangaroo paw', rows: ['K..K.K.', 'KR.KRKR', '.KR.KR.', '..G.G..', '...GG..', 'L..G..L', '.L.G.L.', '..LGL..'], colours: { K: '#29262e', R: '#c2453a', G, L } },
}
export const plantFor = (seed: string) => PLANTS[seed] ?? PLANTS.years

/** Shown in place of a plant whose keytag is still to come. */
export const SEED: Sprite = { rows: ['.S.', 'SSS', 'SSS', '.S.'], colours: { S: '#8a7458' } }

export const VISITOR_SPRITES: Record<string, Sprite> = {
  magpie: { rows: ['.KK......', 'GKRK.....', '..KWWK...', '..KKWWKK.', '...KKKKKK', '....K.K..'], colours: { K, W: '#f4f2ec', G: '#9aa3a8', R: '#c2502d' } },
  lorikeet: { rows: ['.BBB..', 'RBKB..', '.OOGG.', '.OOGGG', '..YGGG', '.....G'], colours: { B: '#3a5fd0', R: '#e0432e', K, O: '#f0812e', Y: '#f2c230', G: '#35a352' } },
  frog: { rows: ['.L...L..', 'LKLLLKL.', 'LLLLLLLL', '.GLLLLG.', 'GG....GG'], colours: { L: '#7ccb52', K, G: '#4c9a38' } },
  bluetongue: { rows: ['.TTT............', 'TKTDTTDTTDTT....', 'BTTTTTTTTTTTTTT.', '..T..T...T..T..T'], colours: { T: '#c69a5d', D: '#7a5533', K, B: '#3d62e0' } },
  possum: { rows: ['.P.P......', 'SSSS...DD.', 'SKSS....D.', 'PSSSSSS.D.', '..SSSSSSD.', '..S.S.SS..'], colours: { P: '#e8a9a0', S: '#a59f9b', D: '#5a5250', K } },
  bee: { rows: ['.WW.', 'YKYK', '.K..'], colours: { W: '#e4f0f5', Y: '#f4c02f', K } },
  echidna: { rows: ['...DSDSD..', '..DSDSDSD.', 'KTTDSDSDSD', '.KTTTTTTT.', '...T...T..'], colours: { D: '#4a3627', S: '#d9b77e', T: '#8a6647', K } },
  cockatoo: { rows: ['..YY.....', '.YWW.....', 'KWKWW....', '..WWWW...', '..WWVWW..', '...WWVWW.', '....K.K..'], colours: { Y: '#f6cf3b', W: '#fbfaf5', V: '#d8d9d4', K: '#45474c' } },
  kookaburra: { rows: ['..NNN....', 'KWWKW....', '.KWWWN...', '..WWNNB..', '..WWNNNN.', '...K.K.NN'], colours: { N: '#6d4a33', W: '#f1e8d8', B: '#57a7d6', K } },
  wombat: { rows: ['.N.N.......', 'NNNNNNNNN..', 'NKNNNNNNNN.', 'ENNNNNNNNNN', 'NNNNNNNNNNN', '.NN.....NN.'], colours: { N: '#7b6553', E: '#4b3a30', K } },
}
