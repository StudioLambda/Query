import * as k from 'docs:figures/kit/iso-kit'
import { arcOf, fillet, frameAlong, resample, solidOf } from 'docs:figures/kit/lathe.mjs'
import { tubePieces, tubeSvg } from 'docs:figures/kit/tube.mjs'

type Point = k.Point3

export const WIDTH = 1216
export const HEIGHT = 740

const BENCH = { x: -122, y: -238, w: 244, d: 462, r: 6 }
const BENCH_H = 12
const FOOT_H = 7

const CORE = [-14, 24] as const
const BASE_H = 10
const SEAT_H = 18
const BELL_R = 23
const BELL_Z = 78
const LINE_Z = 122

const SERVER = { x: -64, y: -226, w: 100, d: 66, r: 2 }
const SERVER_H = 150
const PORT_Y = SERVER.y + SERVER.d

const STAND_Y = -72

const READER = { w: 64, d: 34, h: 58 }
const READER_Y = 160
const READERS = [
  { name: 'MAP', x: -108, exit: -26 },
  { name: 'PAGE', x: -32, exit: -14 },
  { name: 'WATCH', x: 44, exit: -2 },
]

const P: k.Projection = (function () {
  const fitted = k.fitProjection(
    [
      ...k.boxCorners(BENCH, -BENCH_H - FOOT_H, 0),
      ...k.boxCorners(SERVER, 0, SERVER_H),
      [BENCH.x + BENCH.w, BENCH.y, 0],
    ],
    850,
    HEIGHT,
    { pad: 34, azimuth: 40 }
  )

  return { ...fitted, origin: [fitted.origin[0] + WIDTH - 850, fitted.origin[1] + 6] }
})()

const at = (point: Point) => k.iso(point, P)
const S = k.solidSvg
const L = k.lineSvg
const D = k.dotsSvg
const box = (x: number, y: number, w: number, d: number, r = 1): k.Plan => ({ x, y, w, d, r })

/**
 * A closed rectangle on the face that looks to the left.
 */
const onLeft = (x: number, y: number, z: number, w: number, h: number) =>
  k.pathOf([at([x, y, z]), at([x + w, y, z]), at([x + w, y, z + h]), at([x, y, z + h])], true)

/**
 * A closed rectangle on the face that looks to the right.
 */
const onRight = (x: number, y: number, z: number, d: number, h: number) =>
  k.pathOf([at([x, y, z]), at([x, y + d, z]), at([x, y + d, z + h]), at([x, y, z + h])], true)

const fill = (d: string, name: string) => `<path class="${name}" d="${d}"/>`

/**
 * Where the capsule travels, from the seat under the glass to the server.
 */
const LINE = resample(
  fillet(
    [
      [CORE[0], CORE[1], SEAT_H + 6],
      [CORE[0], CORE[1], LINE_Z],
      [CORE[0], PORT_Y - 30, LINE_Z],
    ],
    30
  ),
  4
) as Point[]

/**
 * The cable of each reader, from its back to the cache.
 */
const CABLES = READERS.map(function ({ x, exit }) {
  const from = x + READER.w / 2
  const turn = READER_Y - 14
  const reach = Math.abs(from - exit)

  return resample(
    fillet(
      [
        [from, READER_Y + 2, 2],
        [from, turn, 2],
        [exit, Math.max(turn - reach, 78), 2],
        [exit, CORE[1] + 30, 2],
      ],
      14
    ),
    3
  ) as Point[]
})

function bench() {
  const low = -BENCH_H - FOOT_H
  const out = [`<path class="iso-halo" d="${k.haloOf(BENCH, low, BENCH_H, P)}"/>`]

  for (const [x, y] of k.corners(BENCH, 24)) {
    out.push(S(k.cylinder(x, y, 9, low, FOOT_H, P, 32), { tone: 'lo' }))
  }

  out.push(S(k.slabOf(BENCH, -BENCH_H, BENCH_H, P, 5, 1.4), { tone: 'mid' }))
  out.push(
    L(k.sideSeam(BENCH, -BENCH_H + 3, P, 5), { tone: 'faint' }),
    L(k.planOutline(k.insetPlan(BENCH, 5), 0, P, 5), { tone: 'faint' })
  )

  const screws = k.corners(BENCH, 13)

  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.6, 0, P, 20)).join('')))
  out.push(L(screws.map(([x, y]) => k.lineOnTop([x - 1.7, y], [x + 1.7, y], 0, P)).join('')))

  const ruler = box(BENCH.x + BENCH.w - 24, BENCH.y + 26, 9, 300)

  out.push(S(k.slabOf(ruler, 0, 0.8, P, 2), { tone: 'lo', crease: 'none' }))

  const ticks = k.topTicks(ruler.y + 6, ruler.y + ruler.d - 6, 4, 5, ruler.x, 0.8, [3, 5.6], P, 'y')

  out.push(L(ticks.minor), L(ticks.major, { tone: 'mid' }))

  return out.join('')
}

function server() {
  const { x, y, w, d } = SERVER
  const out = [S(k.slabOf(k.insetPlan(SERVER, -3), 0, 5, P, 3, 0.5), { tone: 'mid' })]

  out.push(S(k.slabOf(SERVER, 5, SERVER_H - 5, P, 3, 1.2), { tone: 'hi' }))

  // The front, which takes the line, and four units under it.
  out.push(L(onLeft(x + 5, PORT_Y, 9, w - 10, SERVER_H - 14), { tone: 'lo' }))
  out.push(
    k.faceTextSvg(k.sideMatrix([x + 11, PORT_Y], SERVER_H - 16, P, 'left'), 'SERVER', {
      size: 7,
      tone: 'mid',
    })
  )

  for (let unit = 0; unit < 4; unit += 1) {
    const z = 14 + unit * 20

    out.push(fill(onLeft(x + 9, PORT_Y, z, w - 18, 16), 'post-recess'))
    out.push(L(onLeft(x + 9, PORT_Y, z, w - 18, 16), { tone: 'mid' }))
    out.push(
      L(
        Array.from({ length: 13 }, (_, slot) =>
          onLeft(x + 38 + slot * 3.6, PORT_Y, z + 4, 1.4, 8)
        ).join('')
      )
    )
    out.push(
      D([at([x + 12, PORT_Y, z + 8]), at([x + w - 12, PORT_Y, z + 8])], { size: 0.7, tone: 'mid' })
    )
    out.push(
      ...[0, 1, 2].map((led) => {
        const [cx, cy] = at([x + 18 + led * 5, PORT_Y, z + 8])

        return `<circle class="post-led" data-led="${unit * 3 + led}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="1.5"/>`
      })
    )
  }

  // The side, with its door, its vents and a handle.
  const side = x + w

  out.push(L(onRight(side, y + 5, 9, d - 10, SERVER_H - 14)))
  out.push(
    L(
      Array.from({ length: 16 }, (_, row) =>
        onRight(side, y + 14, 78 + row * 3.6, d - 28, 1.4)
      ).join('')
    )
  )
  out.push(L(onRight(side, y + 12, 30, 5, 20), { tone: 'mid' }))
  out.push(D([at([side, y + 14.5, 33]), at([side, y + 14.5, 47])], { size: 0.6 }))

  // The top, with a fan.
  const fan = [x + w / 2, y + d / 2] as const

  out.push(L(k.planOutline(k.insetPlan(SERVER, 6), SERVER_H, P, 3), { tone: 'faint' }))
  out.push(L(k.ring(fan[0], fan[1], 20, SERVER_H, P, 48), { tone: 'mid' }))
  out.push(
    L([15, 10, 5].map((r) => k.ring(fan[0], fan[1], r, SERVER_H, P, 40)).join('')),
    L(
      [0, 1, 2, 3]
        .map((turn) => (turn * Math.PI) / 4)
        .map((turn) =>
          k.lineOnTop(
            [fan[0] - Math.cos(turn) * 20, fan[1] - Math.sin(turn) * 20],
            [fan[0] + Math.cos(turn) * 20, fan[1] + Math.sin(turn) * 20],
            SERVER_H,
            P
          )
        )
        .join('')
    )
  )

  return out.join('')
}

/**
 * A ring around the line, where it meets something.
 */
function collar(from: Point, axis: Point, length: number, radius: number, tone: k.Tone = 'mid') {
  return S(
    solidOf(
      [
        [0, radius],
        [length, radius],
      ],
      frameAlong(from, axis),
      P
    ),
    { tone }
  )
}

function line() {
  const visible = LINE.filter(([, y, z]) => z >= BELL_Z + 4 && y >= PORT_Y)
  const pieces = tubePieces(visible, 9, P, { maxLength: 400, caps: false })
  const stand = box(CORE[0] - 7, STAND_Y - 7, 14, 14)
  const out = [collar([CORE[0], PORT_Y, LINE_Z], [0, 1, 0], 7, 14)]

  out.push(S(k.slabOf(k.insetPlan(stand, -5), 0, 3, P, 3, 0.5), { tone: 'mid' }))
  out.push(D(k.corners(k.insetPlan(stand, -5), 3).map(([x, y]) => at([x, y, 3]))))
  out.push(S(k.cylinder(CORE[0], STAND_Y, 3.2, 3, LINE_Z - 14, P, 24), { tone: 'mid' }))
  out.push(
    L([24, 28, 86, 90].map((z) => k.sideArc(CORE[0], STAND_Y, 3.2, z, P)).join(''), {
      tone: 'lo',
    })
  )
  out.push(`<g class="post-glass">${pieces.map((piece) => tubeSvg(piece)).join('')}</g>`)
  out.push('<g data-part="traveller"></g>')
  out.push(collar([CORE[0], STAND_Y - 4, LINE_Z], [0, 1, 0], 8, 11.5))

  return out.join('')
}

function core() {
  const [x, y] = CORE
  const out = [S(k.cylinder(x, y, 40, 0, BASE_H, P, 72, 1), { tone: 'mid' })]

  out.push(L(k.knurl(x, y, 40, 1.5, BASE_H - 2.5, 96, P)))
  out.push(
    `<path class="iso-line post-life-track" d="${k.ring(x, y, 34, BASE_H, P, 72)}"/>`,
    '<path class="iso-line post-life" data-part="life"/>'
  )
  out.push(S(k.cylinder(x, y, 28, BASE_H, SEAT_H - BASE_H, P, 64, 0.8), { tone: 'mid' }))
  out.push(L(k.ring(x, y, BELL_R, SEAT_H, P, 56), { tone: 'mid' }))
  out.push(L(k.ring(x, y, 10, SEAT_H, P, 36)))
  out.push('<g data-part="seat"></g>')

  // The glass: a bell that closes on the line.
  const bell = solidOf(
    [
      [0, BELL_R],
      [BELL_Z - SEAT_H - 16, BELL_R, 1],
      [BELL_Z - SEAT_H - 8, BELL_R - 3, 1],
      [BELL_Z - SEAT_H - 2, 14, 1],
      [BELL_Z - SEAT_H, 12],
    ],
    frameAlong([x, y, SEAT_H], [0, 0, 1]),
    P
  )

  out.push(`<g class="post-glass">${S(bell, { tone: 'hi', crease: 'none' })}</g>`)
  out.push(
    `<path class="iso-line post-shine" d="${k.segment([x - 6, y + 20, SEAT_H + 8], [x - 6, y + 20, BELL_Z - 22], P)}"/>`
  )
  out.push(S(k.cylinder(x, y, 14, BELL_Z - 1, 8, P, 40, 0.6), { tone: 'hi' }))
  out.push(L(k.knurl(x, y, 14, BELL_Z, BELL_Z + 6, 40, P)))

  return out.join('')
}

/**
 * The key of the cache, on a plate beside it.
 */
function plate() {
  const plan = box(40, 0, 52, 124, 3)
  const out = [S(k.slabOf(plan, 0, 4, P, 4, 0.7), { tone: 'mid' })]

  out.push(L(k.planOutline(k.insetPlan(plan, 4), 4, P, 4), { tone: 'faint' }))
  out.push(
    D(
      k.corners(plan, 7).map(([x, y]) => at([x, y, 4])),
      { size: 0.7 }
    )
  )
  out.push(
    k.faceTextSvg(k.topMatrix([62, 115], 4, P, 'y'), 'KEY', { size: 8, tone: 'mid' }),
    k.faceTextSvg(k.topMatrix([78, 115], 4, P, 'y'), '/api/stations/7', { size: 11, tone: 'hi' })
  )

  return out.join('')
}

/**
 * Empty capsules, in a tray beside the server.
 */
function spares() {
  const plan = box(56, -176, 46, 84, 3)
  const out = [S(k.slabOf(plan, 0, 7, P, 4, 0.8), { tone: 'mid' })]

  out.push(L(k.planOutline(k.insetPlan(plan, 4), 7, P, 4), { tone: 'faint' }))
  out.push(
    D(
      k.corners(plan, 4).map(([x, y]) => at([x, y, 7])),
      { size: 0.6 }
    )
  )

  for (let index = 0; index < 4; index += 1) {
    const y = plan.y + 15 + index * 18
    const capsule = solidOf(
      [
        [0, 2.5],
        [1.6, 5.4, 1],
        [4, 6.4, 1],
        [24, 6.4, 1],
        [26.4, 5.4, 1],
        [28, 2.5],
      ],
      frameAlong([plan.x + 9, y, 12], [1, 0, 0]),
      P
    )

    out.push(L(k.planOutline(box(plan.x + 8, y - 7, 30, 14, 5), 7, P, 5)))
    out.push(S(capsule, { tone: 'hi', crease: 'none' }))
    out.push(
      L([6, 22].map((s) => arcOf(frameAlong([plan.x + 9, y, 12], [1, 0, 0]), s, 6.4, P)).join(''), {
        tone: 'mid',
      })
    )
  }

  return out.join('')
}

/**
 * Holds the cables to the bench.
 */
function clips() {
  return CABLES.map(function (cable) {
    const [x, y] = cable.at(-6)!

    return S(k.slabOf(box(x - 4.6, y - 2, 9.2, 5, 1.2), 0, 5, P, 3, 0.4), { tone: 'mid' })
  }).join('')
}

function reader({ name, x }: (typeof READERS)[number], index: number) {
  const { w, d, h } = READER
  const front = READER_Y + d
  const side = x + w
  const plan = box(x, READER_Y, w, d, 2)
  const button = [x + w / 2, READER_Y + d / 2] as const
  const out = [S(k.slabOf(k.insetPlan(plan, -2), 0, 4, P, 3, 0.4), { tone: 'mid' })]

  out.push(S(k.slabOf(plan, 4, h - 4, P, 3, 1), { tone: 'hi' }))

  // The window with the number.
  out.push(fill(onLeft(x + 6, front, 18, w - 12, 32), 'post-window'))
  out.push(L(onLeft(x + 6, front, 18, w - 12, 32), { tone: 'mid' }))
  out.push(
    `<g transform="${k.sideMatrix([x + w / 2, front], 25, P, 'left')}"><clipPath id="post-face-${index}"><rect x="${6 - w / 2}" y="-25" width="${w - 12}" height="32"/></clipPath><g clip-path="url(#post-face-${index})" data-face="${index}"><text class="post-number" text-anchor="middle">–</text><text class="post-number" text-anchor="middle" y="40"></text></g></g>`
  )
  out.push(
    k.faceTextSvg(k.sideMatrix([x + 7, front], 9, P, 'left'), name, { size: 7, tone: 'mid' })
  )
  out.push(L([0, 1, 2, 3].map((slot) => onLeft(x + w - 22 + slot * 4, front, 8, 1.6, 6)).join('')))

  // The side, with its vents.
  out.push(
    L(
      Array.from({ length: 6 }, (_, row) =>
        onRight(side, READER_Y + 8, 22 + row * 4.4, d - 16, 1.6)
      ).join('')
    )
  )
  out.push(
    D(
      [
        [6, 10],
        [d - 6, 10],
        [6, h - 6],
        [d - 6, h - 6],
      ].map(([dy = 0, z = 0]) => at([side, READER_Y + dy, z])),
      { size: 0.6 }
    )
  )

  // The button that asks.
  out.push(L(k.planOutline(k.insetPlan(plan, 4), h, P, 3), { tone: 'faint' }))
  out.push(L(k.ring(button[0], button[1], 12, h, P, 36), { tone: 'mid' }))
  out.push(
    `<g data-button="${index}">${S(k.cylinder(button[0], button[1], 9.5, h, 5, P, 36, 0.8), { tone: 'hi', lit: true })}</g>`
  )

  return `<g class="post-reader" data-reader="${index}" role="button" tabindex="0" aria-label="Ask from the ${name.toLowerCase()}">${out.join('')}</g>`
}

function cables() {
  return CABLES.map(function (cable) {
    const pieces = tubePieces(cable, 2.1, P, { maxLength: 400, caps: false })

    return pieces.map((piece) => tubeSvg(piece, { tone: 'mid' })).join('')
  }).join('')
}

const boxes: readonly (readonly [Point, Point])[] = [
  [
    [BENCH.x, BENCH.y, -BENCH_H],
    [BENCH.x + BENCH.w, BENCH.y + BENCH.d, 0],
  ],
  [
    [SERVER.x, SERVER.y, 0],
    [SERVER.x + SERVER.w, PORT_Y, SERVER_H],
  ],
  [
    [40, 0, 0],
    [92, 124, 4],
  ],
  [
    [56, -176, 0],
    [102, -92, 7],
  ],
  [
    [66, -168, 7],
    [93, -100, 17],
  ],
  [
    [CORE[0] - 3, STAND_Y - 3, 0],
    [CORE[0] + 3, STAND_Y + 3, LINE_Z - 11],
  ],
  ...READERS.map(({ x }): readonly [Point, Point] => [
    [x, READER_Y, 0],
    [x + READER.w, READER_Y + READER.d, READER.h],
  ]),
]

const round = (points: readonly Point[]) =>
  points.map(([x, y, z]): Point => [
    Math.round(x * 10) / 10,
    Math.round(y * 10) / 10,
    Math.round(z * 10) / 10,
  ])

/**
 * What the figure needs in the browser to move and to light the drawing.
 */
export const post = {
  projection: P,
  line: round(LINE),
  cables: CABLES.map(round),
  low: boxes.flatMap(([low]) => low),
  high: boxes.flatMap(([, high]) => high),
  columns: [CORE[0], CORE[1], 40, BASE_H, CORE[0], CORE[1], 28, SEAT_H],
  core: [CORE[0], CORE[1], BASE_H] as Point,
  windows: READERS.flatMap(({ x }) => [x + READER.w / 2, READER_Y + READER.d, 34]),
}

export type Post = typeof post

/**
 * The drawing, from back to front.
 */
export const drawing = [
  bench(),
  server(),
  spares(),
  cables(),
  clips(),
  line(),
  core(),
  plate(),
  ...READERS.map(reader),
].join('')
