import type { Pattern } from '../game/stitch.ts'
import { clamp } from '../art/loom.ts'

export interface XY {
  x: number
  y: number
}
export type Layout = ReturnType<typeof layout>

export function layout(w: number, h: number, p: Pattern, limits?: { top: number; bottom: number }) {
  const phone = w / h <= 1.04
  const compact = h <= 605 && !phone
  const r = phone
    ? clamp(Math.min(w * 0.046, h * 0.025), 14, 23)
    : clamp(Math.min(w * 0.021, h * 0.037), 14.5, 28)
  const cx = phone ? w * 0.5 : w * 0.264
  const dense = p.pins.length >= 9 && (phone ? h < 694 : h < 409)
  const top = (limits?.top ?? (phone ? h * 0.431 : compact ? 41 : 117)) + r * (dense ? 2.12 : 2.39) + 7
  const bottom = (limits?.bottom ?? h - (compact ? 58 : 128)) - r * (dense ? 1.54 : 1.73) - 7
  const xs = p.pins.map((pt) => pt[0]),
    ys = p.pins.map((pt) => pt[1])
  const xmin = Math.min(...xs),
    xmax = Math.max(...xs),
    ymin = Math.min(...ys),
    ymax = Math.max(...ys)
  const breadth = phone ? Math.min(w * 0.816, h * 0.521) : Math.min(w * 0.398, h * 0.816)
  const height = Math.max(bottom - top, r * 4.43)
  const sy = Math.min(height / (ymax - ymin), (breadth / (xmax - xmin)) * 1.33)
  const sx = Math.min(sy * (dense ? 1.38 : phone ? 1.24 : 1.18), breadth / (xmax - xmin))
  const cy = (top + bottom) / 2
  const pins = p.pins.map(([x, y]) => ({
    x: cx + sx * (x - (xmax + xmin) / 2),
    y: cy + sy * (y - (ymax + ymin) / 2),
  }))
  let size = r
  for (const [i, a] of pins.entries())
    for (const b of pins.slice(i + 1)) {
      size = Math.min(size, Math.hypot(a.x - b.x, a.y - b.y) / 3.61)
    }
  return { pins, r: Math.max(11.9, size), cx, cy, top, bottom, phone, compact, w, h }
}
