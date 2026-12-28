import * as k from 'docs:figures/kit/iso-kit'
import { fillet, resample } from 'docs:figures/kit/lathe.mjs'
import { fit, join, lidOf, openParts, plan, round, type Part, type Point } from 'docs:figures/parts'

export const view = { width: 1216, height: 640, free: 0 }

const bench = plan(-292, -136, 584, 256, 6)
const server = plan(-272, -124, 544, 44, 2)
const serverTop = 58
const front = server.y + server.d
const readerY = 68

const stations = [
  { x: -190, name: 'MAP', policy: 'by default' },
  { x: 0, name: 'PAGE', policy: 'stale: false' },
  { x: 190, name: 'WATCH', policy: 'fresh: true' },
]

const parts = openParts(
  fit([...k.boxCorners(bench, -19, 0), [-190, 0, 130], [server.x, server.y, 100]], view, {
    pad: 40,
    azimuth: 54,
  })
)
const { P, line, slab, dots, onLeft } = parts

const routes = stations.map(
  ({ x }) =>
    resample(
      fillet(
        [
          [x, 0, 24],
          [x, 0, 126],
          [x, -102, 126],
          [x, -102, 40],
        ],
        42
      ),
      3
    ) as Point[]
)

const cables = stations.map(({ x }): Point[] => [
  [x, readerY + 2, 2],
  [x, 52, 2],
  [x, 34, 2],
])

function drawServer(): Part {
  const { x, w } = server
  const racks = Array.from({ length: 9 }, (_, index) => x + 12 + index * 58)

  return {
    still: [
      slab(k.insetPlan(server, -3), 0, 5),
      slab(server, 5, serverTop - 5, { tone: 'hi' }, 1.2),
      line(onLeft(x + 5, front, 8, w - 10, serverTop - 12)),
      ...racks.flatMap((from) => [
        parts.fill(onLeft(from, front, 14, 52, 22), 'figure-recess'),
        line(onLeft(from, front, 14, 52, 22), { tone: 'mid' }),
        line(
          Array.from({ length: 8 }, (_, slot) =>
            onLeft(from + 22 + slot * 3.4, front, 19, 1.4, 12)
          ).join('')
        ),
      ]),
      parts.textOnLeft(x + 12, front, 42, 'SERVER'),
      line(k.planOutline(k.insetPlan(server, 5), serverTop, P, 3), { tone: 'faint' }),
      dots(k.corners(server, 10).map(([x, y]) => [x, y, serverTop])),
    ].join(''),
    moving: racks
      .flatMap((from, rack) =>
        [0, 1, 2].map((led) =>
          parts.led([from + 5 + led * 5, front, 25], String(Math.floor(rack / 3)))
        )
      )
      .join(''),
  }
}

function drawStation({ x, name, policy }: (typeof stations)[number], index: number): Part {
  const label = plan(x + 48, 0, 24, 102, 3)
  const { still, moving } = parts.reader(x - 32, readerY, name, index)
  const outside = routes[index]!.filter(([, y, z]) => z >= 82 || (y < -50 && z >= serverTop))

  return join([
    {
      still: [
        parts.collar([x, -102, serverTop], [0, 0, 1], 7, 14),
        parts.tube(cables[index]!, 2.1),
        slab(plan(x - 4.6, 44, 9.2, 5, 1.2), 0, 5, {}, 0.4),
        parts.glass(parts.tube(outside, 9, 'hi')),
      ].join(''),
      moving: `<g data-traveller="${index}"></g>`,
    },
    parts.bell([x, 0], index),
    {
      still: [
        slab(label, 0, 3),
        dots([
          [x + 60, 5, 3],
          [x + 60, 97, 3],
        ]),
        parts.textOnTop(x + 63.5, 91, 3, policy, 10, 'hi'),
      ].join(''),
      moving: '',
    },
    // The reader stands in front of the ring, so it goes over it.
    { still: '', moving: still + moving },
  ])
}

/**
 * The drawing of the three lamps.
 */
export const drawing = join([
  { still: parts.bench(bench), moving: '' },
  drawServer(),
  ...stations.map(drawStation),
])

/**
 * What the browser needs to move and to light it.
 */
export const lamps = {
  solids: {
    projection: P,
    boxes: [
      [[bench.x, bench.y, -12], [bench.x + bench.w, bench.y + bench.d, 0], 6],
      [
        [server.x, server.y, 0],
        [server.x + server.w, front, serverTop],
      ],
      ...stations.map(({ x }) => [
        [x - 32, readerY, 0],
        [x + 32, readerY + 34, 58],
      ]),
      ...stations.map(({ x }) => [
        [x + 48, 0, 0],
        [x + 72, 102, 3],
      ]),
    ] as [Point, Point, number?][],
    columns: stations.flatMap(({ x }) => [
      [x, 0, 40, 10],
      [x, 0, 28, 18],
    ]) as [number, number, number, number][],
    rounds: stations.map(({ x }) => lidOf([x, 0])),
  },
  stations: stations.map(({ x }, index) => ({
    x,
    route: round(routes[index]!),
    cable: cables[index]!,
    window: [x, readerY + 34, 34] as Point,
  })),
}

export type LampsPlan = typeof lamps
