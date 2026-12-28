import * as k from 'docs:figures/kit/iso-kit'
import { arcOf, frameAlong, solidOf } from 'docs:figures/kit/lathe.mjs'
import { tubePieces, tubeSvg } from 'docs:figures/kit/tube.mjs'
import type { Round } from 'docs:figures/scene'

export type Point = k.Point3

/**
 * A part of a drawing: what never moves, and what does.
 */
export interface Part {
  readonly still: string
  readonly moving: string
}

/**
 * The plan of a box: a corner and its size.
 */
export const plan = (x: number, y: number, w: number, d: number, r = 1): k.Plan => ({
  x,
  y,
  w,
  d,
  r,
})

/**
 * Joins parts, from back to front.
 */
export const join = (parts: readonly Part[]): Part => ({
  still: parts.map(({ still }) => still).join(''),
  moving: parts.map(({ moving }) => moving).join(''),
})

/**
 * Rounds a route, as the browser downloads it.
 */
export const round = (points: readonly Point[]) =>
  points.map(([x, y, z]): Point => [
    Math.round(x * 10) / 10,
    Math.round(y * 10) / 10,
    Math.round(z * 10) / 10,
  ])

/**
 * Fits a drawing in the right part of its view, and leaves the rest free.
 */
export function fit(
  points: readonly Point[],
  view: { readonly width: number; readonly height: number; readonly free: number },
  options: k.FitOptions
): k.Projection {
  const fitted = k.fitProjection([...points], view.width - view.free, view.height, options)

  return { ...fitted, origin: [fitted.origin[0] + view.free, fitted.origin[1]] }
}

/**
 * The lid of a bell, for the light.
 */
export const lidOf = ([x, y]: readonly [number, number]): Round => ({
  from: [x, y, 77],
  to: [x, y, 85],
  radius: 14,
})

/**
 * The things that the figures are made of, seen by one camera.
 */
export function openParts(P: k.Projection) {
  const at = (point: Point) => k.iso(point, P)
  const solid = k.solidSvg
  const line = k.lineSvg
  const dots = (points: readonly Point[], size = 0.6) => k.dotsSvg(points.map(at), { size })
  const slab = (box: k.Plan, z: number, h: number, style: k.SolidStyle = {}, bevel = 0.6) =>
    solid(k.slabOf(box, z, h, P, 4, bevel), { tone: 'mid', ...style })
  const post = (x: number, y: number, r: number, z: number, h: number, style?: k.SolidStyle) =>
    solid(k.cylinder(x, y, r, z, h, P, r > 20 ? 72 : 36, 0.8), { tone: 'mid', ...style })

  /** A closed rectangle on the face that looks to the left. */
  const onLeft = (x: number, y: number, z: number, w: number, h: number) =>
    k.pathOf([at([x, y, z]), at([x + w, y, z]), at([x + w, y, z + h]), at([x, y, z + h])], true)

  /** A closed rectangle on the face that looks to the right. */
  const onRight = (x: number, y: number, z: number, d: number, h: number) =>
    k.pathOf([at([x, y, z]), at([x, y + d, z]), at([x, y + d, z + h]), at([x, y, z + h])], true)

  const fill = (d: string, name: string) => `<path class="${name}" d="${d}"/>`
  const text = (matrix: string, words: string, size: number, tone: k.Tone = 'mid') =>
    k.faceTextSvg(matrix, words, { size, tone })
  const textOnLeft = (x: number, y: number, z: number, words: string, size = 7) =>
    text(k.sideMatrix([x, y], z, P, 'left'), words, size)
  const textOnTop = (x: number, y: number, z: number, words: string, size: number, tone?: k.Tone) =>
    text(k.topMatrix([x, y], z, P, 'y'), words, size, tone)

  /**
   * The bench under everything, on its feet, with a ruler along one side.
   */
  function bench(box: k.Plan, h = 12, foot = 7) {
    const low = -h - foot
    const screws = k.corners(box, 13)
    const ruler = plan(box.x + box.w - 24, box.y + 26, 9, Math.min(300, box.d - 52))
    const ticks = k.topTicks(
      ruler.y + 6,
      ruler.y + ruler.d - 6,
      4,
      5,
      ruler.x,
      0.8,
      [3, 5.6],
      P,
      'y'
    )

    return [
      `<path class="iso-halo" d="${k.haloOf(box, low, h, P)}"/>`,
      ...k.corners(box, 24).map(([x, y]) => post(x, y, 9, low, foot, { tone: 'lo' })),
      slab(box, -h, h, {}, 1.4),
      line(k.sideSeam(box, -h + 3, P, 4), { tone: 'faint' }),
      line(k.planOutline(k.insetPlan(box, 5), 0, P, 4), { tone: 'faint' }),
      line(screws.map(([x, y]) => k.ring(x, y, 2.6, 0, P, 20)).join('')),
      line(screws.map(([x, y]) => k.lineOnTop([x - 1.7, y], [x + 1.7, y], 0, P)).join('')),
      slab(ruler, 0, 0.8, { tone: 'lo', crease: 'none' }, 0),
      line(ticks.minor),
      line(ticks.major, { tone: 'mid' }),
    ].join('')
  }

  /**
   * A pipe or a cable.
   */
  const tube = (route: readonly Point[], radius: number, tone: k.Tone = 'mid') =>
    tubePieces(route, radius, P, { maxLength: 400, caps: false })
      .map((piece) => tubeSvg(piece, { tone }))
      .join('')

  const glass = (content: string) => `<g class="figure-glass">${content}</g>`

  /**
   * A ring around a pipe, where it meets something.
   */
  const collar = (from: Point, axis: Point, length: number, radius: number) =>
    solid(
      solidOf(
        [
          [0, radius],
          [length, radius],
        ],
        frameAlong(from, axis),
        P
      ),
      { tone: 'mid' }
    )

  /**
   * A place that keeps one answer warm: a base with the lifetime around
   * it, and a bell of glass.
   */
  function bell([x, y]: readonly [number, number], index: number, size = 1): Part {
    const base = 10
    const seat = 18
    const radius = 23 * size
    const top = 78

    return {
      still: [
        post(x, y, 40 * size, 0, base),
        line(k.knurl(x, y, 40 * size, 1.5, base - 2.5, 96, P)),
        `<path class="iso-line figure-life-track" d="${k.ring(x, y, 34 * size, base, P, 72)}"/>`,
        post(x, y, 28 * size, base, seat - base),
        line(k.ring(x, y, radius, seat, P, 56), { tone: 'mid' }),
        line(k.ring(x, y, 10, seat, P, 36)),
        glass(
          solid(
            solidOf(
              [
                [0, radius],
                [top - seat - 16, radius, 1],
                [top - seat - 8, radius - 3, 1],
                [top - seat - 2, 14, 1],
                [top - seat, 12],
              ],
              frameAlong([x, y, seat], [0, 0, 1]),
              P
            ),
            { crease: 'none' }
          )
        ),
        line(k.segment([x - 6, y + 20, seat + 8], [x - 6, y + 20, top - 22], P), {
          className: 'figure-shine',
        }),
      ].join(''),
      // The lid is over what goes in, and over the lights behind it.
      moving: [
        `<path class="iso-line figure-life" data-life="${index}"/><g data-seat="${index}"></g>`,
        post(x, y, 14, top - 1, 8, { tone: 'hi' }),
        line(k.knurl(x, y, 14, top, top + 6, 40, P)),
      ].join(''),
    }
  }

  /**
   * A counter that asks for a number and shows it, with a button on top.
   */
  function reader(x: number, y: number, name: string, index: number): Part {
    const [w, d, h] = [64, 34, 58]
    const front = y + d
    const side = x + w
    const box = plan(x, y, w, d, 2)
    const button = [x + w / 2, y + d / 2] as const
    const body = k.slabOf(box, 4, h - 4, P, 4, 1)
    const cap = solid(k.cylinder(...button, 9.5, h, 5, P, 36, 0.8), { tone: 'hi', lit: true })

    return {
      still: [
        slab(k.insetPlan(box, -2), 0, 4),
        solid(body, { tone: 'hi' }),
        fill(onLeft(x + 6, front, 18, w - 12, 32), 'figure-recess'),
        line(onLeft(x + 6, front, 18, w - 12, 32), { tone: 'mid' }),
        textOnLeft(x + 7, front, 9, name),
        line([0, 1, 2, 3].map((slot) => onLeft(x + w - 22 + slot * 4, front, 8, 1.6, 6)).join('')),
        line(
          Array.from({ length: 6 }, (_, row) =>
            onRight(side, y + 8, 22 + row * 4.4, d - 16, 1.6)
          ).join('')
        ),
        dots([
          [side, y + 6, 10],
          [side, front - 6, 10],
          [side, y + 6, h - 6],
          [side, front - 6, h - 6],
        ]),
        line(k.planOutline(k.insetPlan(box, 4), h, P, 3), { tone: 'faint' }),
        line(k.ring(...button, 12, h, P, 36), { tone: 'mid' }),
      ].join(''),
      moving: [
        `<g class="figure-control" data-reader="${index}" role="button" tabindex="0" aria-label="Ask from ${name.toLowerCase()}">`,
        fill(body.fill, 'figure-hit'),
        `<g transform="${k.sideMatrix([x + w / 2, front], 25, P, 'left')}">`,
        `<clipPath id="face-${index}-${Math.round(P.origin[0])}"><rect x="${6 - w / 2}" y="-25" width="${w - 12}" height="32"/></clipPath>`,
        `<g clip-path="url(#face-${index}-${Math.round(P.origin[0])})" data-face="${index}">`,
        '<text class="figure-number" text-anchor="middle">–</text>',
        '<text class="figure-number" text-anchor="middle" y="40"></text></g></g>',
        `<g data-button="${index}">${cap}</g></g>`,
      ].join(''),
    }
  }

  /**
   * An empty capsule that lies on something.
   */
  function capsule([x, y, z]: Point) {
    const frame = frameAlong([x, y, z], [1, 0, 0])

    return [
      solid(
        solidOf(
          [
            [0, 2.5],
            [1.6, 5.4, 1],
            [4, 6.4, 1],
            [24, 6.4, 1],
            [26.4, 5.4, 1],
            [28, 2.5],
          ],
          frame,
          P
        ),
        { tone: 'hi', crease: 'none' }
      ),
      line([6, 22].map((s) => arcOf(frame, s, 6.4, P)).join(''), { tone: 'mid' }),
    ].join('')
  }

  const led = (point: Point, name: string) => {
    const [x, y] = at(point)

    return `<circle class="figure-led" data-led="${name}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.5"/>`
  }

  return {
    P,
    at,
    solid,
    line,
    dots,
    slab,
    post,
    onLeft,
    onRight,
    fill,
    textOnLeft,
    textOnTop,
    bench,
    tube,
    glass,
    collar,
    bell,
    reader,
    capsule,
    led,
  }
}
