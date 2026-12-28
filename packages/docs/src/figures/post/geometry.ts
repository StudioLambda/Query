import * as k from 'docs:figures/kit/iso-kit'
import { fillet, resample } from 'docs:figures/kit/lathe.mjs'
import { fit, join, lidOf, openParts, plan, round, type Part, type Point } from 'docs:figures/parts'
import type { Round } from 'docs:figures/scene'

export const view = { width: 1216, height: 740, free: 366 }

const bench = plan(-122, -238, 244, 462, 6)
const server = plan(-64, -226, 100, 66, 2)
const serverTop = 150
const port = server.y + server.d
const core = [-14, 24] as const
const lineTop = 122
const stand = -72
const readerY = 160
const readers = [
  { name: 'MAP', x: -108, exit: -26 },
  { name: 'PAGE', x: -32, exit: -14 },
  { name: 'WATCH', x: 44, exit: -2 },
]

const parts = openParts(
  fit([...k.boxCorners(bench, -19, 0), ...k.boxCorners(server, 0, serverTop)], view, {
    pad: 34,
    azimuth: 40,
  })
)
const { P, line, slab, post, dots, onLeft, onRight } = parts

/** Where the capsule travels, from its seat under the glass to the server. */
const route = resample(
  fillet(
    [
      [...core, 24],
      [...core, lineTop],
      [core[0], port - 30, lineTop],
    ],
    30
  ),
  3
) as Point[]

/** The cable of each reader, from its back to the cache. */
const cables = readers.map(function ({ x, exit }) {
  const from = x + 32
  const turn = readerY - 14

  return resample(
    fillet(
      [
        [from, readerY + 2, 2],
        [from, turn, 2],
        [exit, Math.max(turn - Math.abs(from - exit), 78), 2],
        [exit, core[1] + 30, 2],
      ],
      14
    ),
    3
  ) as Point[]
})

function drawServer(): Part {
  const { x, w, y, d } = server
  const side = x + w
  const fan = [x + w / 2, y + d / 2] as const
  const units = [0, 1, 2, 3].map((unit) => 14 + unit * 20)

  return {
    still: [
      slab(k.insetPlan(server, -3), 0, 5),
      slab(server, 5, serverTop - 5, { tone: 'hi' }, 1.2),
      line(onLeft(x + 5, port, 9, w - 10, serverTop - 14)),
      parts.textOnLeft(x + 11, port, serverTop - 16, 'SERVER'),
      ...units.flatMap((z) => [
        parts.fill(onLeft(x + 9, port, z, w - 18, 16), 'figure-recess'),
        line(onLeft(x + 9, port, z, w - 18, 16), { tone: 'mid' }),
        line(
          Array.from({ length: 13 }, (_, slot) =>
            onLeft(x + 38 + slot * 3.6, port, z + 4, 1.4, 8)
          ).join('')
        ),
        dots(
          [
            [x + 12, port, z + 8],
            [side - 12, port, z + 8],
          ],
          0.7
        ),
      ]),
      line(onRight(side, y + 5, 9, d - 10, serverTop - 14)),
      line(
        Array.from({ length: 16 }, (_, row) =>
          onRight(side, y + 14, 78 + row * 3.6, d - 28, 1.4)
        ).join('')
      ),
      line(onRight(side, y + 12, 30, 5, 20), { tone: 'mid' }),
      dots([
        [side, y + 14.5, 33],
        [side, y + 14.5, 47],
      ]),
      line(k.planOutline(k.insetPlan(server, 6), serverTop, P, 3), { tone: 'faint' }),
      line(k.ring(...fan, 20, serverTop, P, 48), { tone: 'mid' }),
      line([15, 10, 5].map((r) => k.ring(...fan, r, serverTop, P, 40)).join('')),
      line(
        [0, 1, 2, 3]
          .map((turn) => [Math.cos((turn * Math.PI) / 4) * 20, Math.sin((turn * Math.PI) / 4) * 20])
          .map(([dx = 0, dy = 0]) =>
            k.lineOnTop([fan[0] - dx, fan[1] - dy], [fan[0] + dx, fan[1] + dy], serverTop, P)
          )
          .join('')
      ),
    ].join(''),
    moving: units
      .flatMap((z, unit) =>
        [0, 1, 2].map((led) => parts.led([x + 18 + led * 5, port, z + 8], String(unit * 3 + led)))
      )
      .join(''),
  }
}

function drawLine(): Part {
  const base = plan(core[0] - 12, stand - 12, 24, 24, 3)

  return {
    still: [
      parts.collar([core[0], port, lineTop], [0, 1, 0], 7, 14),
      slab(base, 0, 3),
      dots(k.corners(base, 3).map(([x, y]) => [x, y, 3])),
      post(core[0], stand, 3.2, 3, lineTop - 14),
      line([24, 28, 86, 90].map((z) => k.sideArc(core[0], stand, 3.2, z, P)).join('')),
      parts.glass(
        parts.tube(
          route.filter(([, y, z]) => z >= 82 && y >= port),
          9,
          'hi'
        )
      ),
      parts.collar([core[0], stand - 4, lineTop], [0, 1, 0], 8, 11.5),
    ].join(''),
    moving: '<g data-traveller="0"></g>',
  }
}

/** The key of the cache, on a plate beside it. */
function drawPlate(): Part {
  const box = plan(40, 0, 52, 124, 3)

  return {
    still: [
      slab(box, 0, 4),
      line(k.planOutline(k.insetPlan(box, 4), 4, P, 4), { tone: 'faint' }),
      dots(
        k.corners(box, 7).map(([x, y]) => [x, y, 4]),
        0.7
      ),
      parts.textOnTop(62, 115, 4, 'KEY', 8),
      parts.textOnTop(78, 115, 4, '/api/stations/7', 11, 'hi'),
    ].join(''),
    moving: '',
  }
}

/** Empty capsules, in a tray beside the server. */
function drawSpares(): Part {
  const tray = plan(56, -176, 46, 84, 3)
  const rows = [0, 1, 2, 3].map((index) => tray.y + 15 + index * 18)

  return {
    still: [
      slab(tray, 0, 7),
      line(k.planOutline(k.insetPlan(tray, 4), 7, P, 4), { tone: 'faint' }),
      dots(k.corners(tray, 4).map(([x, y]) => [x, y, 7])),
      ...rows.flatMap((y) => [
        line(k.planOutline(plan(tray.x + 8, y - 7, 30, 14, 5), 7, P, 5)),
        parts.capsule([tray.x + 9, y, 12]),
      ]),
    ].join(''),
    moving: '',
  }
}

const drawCables = (): Part => ({
  still: [
    ...cables.map((cable) => parts.tube(cable, 2.1)),
    ...cables.map(function (cable) {
      const [x, y] = cable.at(-6)!

      return slab(plan(x - 4.6, y - 2, 9.2, 5, 1.2), 0, 5, {}, 0.4)
    }),
  ].join(''),
  moving: '',
})

/**
 * The drawing of the post office.
 */
export const drawing = join([
  { still: parts.bench(bench), moving: '' },
  drawServer(),
  drawSpares(),
  drawCables(),
  drawLine(),
  parts.bell(core, 0),
  drawPlate(),
  ...readers.map(({ x, name }, index) => parts.reader(x, readerY, name, index)),
])

/**
 * What the browser needs to move and to light it.
 */
export const office = {
  solids: {
    projection: P,
    boxes: [
      [[bench.x, bench.y, -12], [bench.x + bench.w, bench.y + bench.d, 0], 6],
      [
        [server.x, server.y, 0],
        [server.x + server.w, port, serverTop],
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
        [core[0] - 3, stand - 3, 0],
        [core[0] + 3, stand + 3, lineTop - 11],
      ],
      ...readers.map(({ x }) => [
        [x, readerY, 0],
        [x + 64, readerY + 34, 58],
      ]),
    ] as [Point, Point, number?][],
    columns: [
      [...core, 40, 10],
      [...core, 28, 18],
    ] as [number, number, number, number][],
    rounds: [
      lidOf(core),
      // The ring that holds the line, and the empty capsules.
      {
        from: [core[0], stand - 4, lineTop],
        to: [core[0], stand + 4, lineTop],
        radius: 11.5,
      },
      ...[-161, -143, -125, -107].map((y): Round => ({
        from: [71, y, 12],
        to: [86, y, 12],
        radius: 6.4,
        isCapsule: true,
      })),
    ] as Round[],
  },
  route: round(route),
  cables: cables.map(round),
  core,
  windows: readers.map(({ x }): Point => [x + 32, readerY + 34, 34]),
  leds: [server.x + 24, port + 12, 44] as Point,
}

export type OfficePlan = typeof office
