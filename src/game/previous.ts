import { levels, perDistrict, districts } from './levels.ts'
import { done, fly, moves, pattern, startThread, visited } from './stitch.ts'
import type { Result, Save } from './session.ts'

// Only for importing v2 files. Verify old unlocks with the actual seams
// before discarding obsolete post routes. No geometry or scores are reused.
const routes = [
  ['B', 'A-B A-D B-C B-E C-E C-F D-E D-G E-G E-H F-H', '', 'ACD', 'F'], // venlo
  ['D', 'A-B A-F B-C B-F B-G C-D C-G D-E D-H E-H F-I G-H G-I G-J G-K H-K', '', 'ABFI', 'J'], // mural
  ['D', 'A-D A-E A>B B-C C-F C-G D-E D-H D-J E-F E-H F-I G-I G-L H-J H-K I-K I-L', '', 'BCEF', 'L'], // garden
  ['J', 'A-B A-E B-C B-E C-D C-F C-G D-G D-H E-I F-G F-I F-J G-H H-K I-J J>K K>G', '', 'BDEGI', 'A'], // arches
  [
    'M',
    'A-F A-G B-C B-G B-H C-D C-H D-E D-H D>I E-I E-J F-K G-H G>F H-I I-J I-M J-M K-L L-M',
    '',
    'CEFHJ',
    'K',
  ], // spa
  ['C', 'A-B A-G B-C B-G B~D C-D D-E D-H E-I F-G F-J G*K G-J H-I H-K H-L I~L J-K K-L', 'H', 'IJKL', 'F'], // cinema
  [
    'D',
    'A-B A-E A-F B-F B-L C*D C-L D*H D-G E-F E~I F-G F-J F-L G-H G-K G-L G>J H~K I-J J-K',
    'GI',
    'BFHKL',
    'E',
  ], // works
  [
    'K',
    'A-F A~B B*G B-C B-F C-D C-H C~I D-E D-I D-J E~J F*K F-G G-K G-L G>H H-L H-N I-N I-O J-O L-M M>H',
    'HM',
    'BCDGLN',
    'A',
  ], // mosque
  [
    'A',
    'A-B A-D B-C B-M B>E C-E D-F D-M D>B D~J E*L E-G E-M F*M F-H F-I F~G G-K G-L G~M H-I I-J K-L',
    'GI',
    'BCEKLM',
    'H',
  ], // helios
  [
    'A',
    'A*F A-B B-C B-F B-G C-D C-I C>H D-E D-I D-J E~J F-K G*H G~L H*M I-J I-M I>N J-N K-L K>G L-M M~N',
    'GIN',
    'BCDHJKL',
    'E',
  ], // party
  [
    'D',
    'A-B A-E B-C B-F B-G C-D C-G C-H D-H E-F E-I E-J F-G F-J F-K G-H G-K H-L I-J J-K K-L',
    '',
    'ABHKL',
    'I',
  ], // quay
  [
    'D',
    'A-B A-F A-K B-C B-F B-K C-F C-I C-K D-E D-G D-H E-H E-L F-G G-H G>C I-J I-K I-L J-L',
    '',
    'AEFIK',
    'J',
  ], // sail
  [
    'K',
    'A-F A-G B-C B-G B-H C-D C-H D-H D-I E-I E-J E>D F-G F-K G-H G-K G-L H-I H-L I-M J-M K-L L-M',
    '',
    'BEJLM',
    'A',
  ], // swing
  [
    'A',
    'A-B A-F A>E B-G C-D C-G D-G D-H E-F E-I E-M E>J F-G F-J G-H G-K H-K H-L H-N I-J I-M J-K K-L L-N',
    '',
    'EFGHIL',
    'C',
  ], // malakoff
  [
    'C',
    'A-B A-F B-C B-F C-D C-H C-I D-E D-I D-J E-J F-G F>K G-H G-K G-L H-I H-M I-M I-N J-N J>I K-L L-M M-N',
    '',
    'EFHIJL',
    'A',
  ], // cocoa
  [
    'L',
    'A-B A-E B*F B-C B-E C-D C-F C-G D*G D-H E-F E~I F-G G-H G-K H-K H-L I-M J-M J>F J~N K-N K-O L-O',
    'CG',
    'BEHJKN',
    'A',
  ], // silos
  [
    'D',
    'A-B A-D B*C B-D C-E C-F C-N D-H E-H E>F E~I F-G F-I F-J F-N G-J G-N G~K H*I H>L I-J I-L J-M K-M',
    'IM',
    'BCGHJN',
    'K',
  ], // crane
  [
    'J',
    'A-B A-G A~F B*H B-C B>G C-H C~D D-E D-I D>H E-J F-G G-K G-L G~H H-I H-M I-J I-N J*N K-L L-M L-O M-N M-O',
    'IK',
    'ACDFHMN',
    'O',
  ], // severin
  [
    'E',
    'A-F A-G B~C B~G B~H C-D C-H C-I D-E D>I D>J E*J F-G F-K F-L G-L G-M H-I H-N I*J I-N I-O J-O K*L L-M M-N N>O',
    'GIN',
    'BCDHLMO',
    'K',
  ], // cranes
  [
    'G',
    'A-B A-E A-F B*G B-C B-F C-D C-G C-H D-I E-F F-J G*L G-K H*I H-L H-M H>D J-N J~K K-O K~L L-M L-O L-P M~P N-O N>K P>O',
    'BKL',
    'CDFHIMNP',
    'E',
  ], // lantern
] as const

type Previous = Omit<Save, 'version' | 'introduced' | 'carried'> & { version: 2 }

function validate(index: number, run: Result, complete?: boolean) {
  if (
    !levels[index] ||
    !run ||
    !Array.isArray(run.route) ||
    !Number.isSafeInteger(run.hints) ||
    run.hints < 0 ||
    run.hints > 3 ||
    !Number.isSafeInteger(run.undone) ||
    run.undone < 0
  )
    return false
  const old = routes[index - perDistrict]
  const p = old ? pattern(levels[index].pattern.pins, old[0], old[1], old[2]) : levels[index].pattern
  const name = (to: number) => String.fromCharCode(65 + to)
  let t = startThread(p),
    finished = false
  for (const to of run.route) {
    if (finished) return false
    const f = moves(p, t).find((f) => f.to === to)
    if (!f) return false
    if (old) {
      if ((index >= perDistrict * 2 || old[3].includes(name(to))) && visited(p, t, to)) return false
      if (name(to) === old[4]) {
        if (!Array.from(old[3]).every((c) => visited(p, t, c.charCodeAt(0) - 65))) return false
        finished = true
      }
    }
    t = fly(t, f)
    if (!old) finished = done(p, t)
  }
  return complete === undefined || finished === complete
}

export function validPrevious(old: Previous) {
  if (
    !Number.isInteger(old.index) ||
    !Number.isInteger(old.solved) ||
    old.index < 0 ||
    old.index > old.solved ||
    old.solved > levels.length ||
    !old.records ||
    !old.drafts ||
    !Array.isArray(old.spent) ||
    old.spent.length !== districts.length ||
    old.spent.some((v) => !Number.isInteger(v) || v < 0 || v > 3) ||
    !validate(old.index, old)
  )
    return false
  for (let i = perDistrict; i < old.solved; i++) if (!old.records[i]?.length) return false
  for (const [id, runs] of Object.entries(old.records)) {
    if (
      !Array.isArray(runs) ||
      runs.length > 3 ||
      !runs.length ||
      !runs.every((r) => validate(Number(id), r, true))
    )
      return false
  }
  return Object.entries(old.drafts).every(
    ([i, run]) => Number(i) !== old.index && Number(i) <= old.solved && validate(Number(i), run, false)
  )
}
