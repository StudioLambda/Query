import * as k from 'docs:figures/kit/iso-kit'
import { fit, join, openParts, plan, type Part, type Point } from 'docs:figures/parts'
import type { Round } from 'docs:figures/scene'

export const view = { width: 640, height: 560, free: 0 }

const bench = plan(-84, -116, 176, 300, 6)
const printer = plan(-54, -92, 104, 84, 4)
const printerTop = 70
const slot = printer.y + printer.d
const bin = plan(-28, 142, 56, 28, 3)
const tapeZ = 9
const lamp = [-26, -52] as const
const wheel = [printer.x + printer.w + 5, -50, 38] as const

const parts = openParts(
  fit([...k.boxCorners(bench, -19, 0), ...k.boxCorners(printer, 0, 112)], view, {
    pad: 34,
    azimuth: 42,
  })
)
const { P, at, line, slab, post, dots, onLeft, onRight } = parts

/** How long the visible part of the tape is. */
const length = bin.y - slot

const tape = k.pathOf(
  [at([-17, slot, tapeZ]), at([17, slot, tapeZ]), at([17, bin.y, tapeZ]), at([-17, bin.y, tapeZ])],
  true
)

function drawPrinter(): Part {
  const { x, y, w, d } = printer
  const side = x + w
  const reel = [x + 72, y + 42] as const

  return {
    still: [
      slab(k.insetPlan(printer, -4), 0, 5),
      slab(printer, 5, printerTop - 5, { tone: 'hi' }, 1.6),
      line(k.sideSeam(printer, 26, P, 4), { tone: 'lo' }),
      line(k.sideSeam(printer, 28, P, 4), { tone: 'faint' }),
      parts.fill(onLeft(-24, slot, 6, 48, 12), 'figure-recess'),
      line(onLeft(-24, slot, 6, 48, 12), { tone: 'mid' }),
      parts.textOnLeft(x + 10, slot, 52, 'EVENTS', 9),
      line(
        Array.from({ length: 10 }, (_, row) => onLeft(x + 58 + row * 3.8, slot, 36, 1.6, 22)).join(
          ''
        )
      ),
      dots([
        [x + 6, slot, 11],
        [side - 6, slot, 11],
        [x + 6, slot, 64],
        [side - 6, slot, 64],
      ]),
      line(onRight(side, y + 8, 10, d - 16, 12)),
      dots([
        [side, y + 12, 16],
        [side, slot - 12, 16],
      ]),
      line(k.planOutline(k.insetPlan(printer, 6), printerTop, P, 4), { tone: 'faint' }),

      // The reel of clean paper, and the lamp.
      post(...reel, 26, printerTop, 3),
      post(...reel, 22, printerTop + 3, 13, { tone: 'hi' }),
      line([19, 16, 13, 10].map((r) => k.ring(...reel, r, printerTop + 16, P, 48)).join('')),
      post(...reel, 5, printerTop + 16, 5, { tone: 'hi' }),
      post(...lamp, 17, printerTop, 4),
      line(k.knurl(...lamp, 17, printerTop + 0.6, printerTop + 3.4, 44, P)),
      parts.glass(
        parts.solid(k.cylinder(...lamp, 12, printerTop + 4, 28, P, 44, 0.8), { crease: 'lo' })
      ),
      post(...lamp, 12, printerTop + 32, 3, { tone: 'hi' }),

      // The wheel that pulls the tape.
      parts.collar([side, wheel[1], wheel[2]], [1, 0, 0], 5, 6),
      parts.collar([side + 5, wheel[1], wheel[2]], [1, 0, 0], 5, 21),
    ].join(''),
    moving: '<path class="iso-line figure-spokes" data-wheel="0" data-tone="hi"/>',
  }
}

function drawTape(): Part {
  const guide = plan(-24, slot, 48, bin.y - slot + 10, 2)

  return {
    still: [
      slab(guide, 0, tapeZ - 1),
      line(
        [-21.5, 21.5].map((x) => k.lineOnTop([x, slot + 4], [x, bin.y - 2], tapeZ - 1, P)).join(''),
        { tone: 'lo' }
      ),
      `<path class="figure-tape" d="${tape}"/>`,
    ].join(''),
    moving: [
      `<clipPath id="tape"><path d="${tape}"/></clipPath>`,
      `<g clip-path="url(#tape)"><g transform="${k.topMatrix([4, bin.y], tapeZ, P, 'y')}">`,
      // The top of the letters is towards the lower x, and the holes go along both edges.
      '<g data-tape="0"><path class="figure-holes" d="M-2000 -18H2000M-2000 10.5H2000"/></g>',
      '</g></g>',
      slab(bin, 0, 22, { tone: 'hi' }),
      line(k.planOutline(k.insetPlan(bin, 5), 22, P, 4), { tone: 'mid' }),
      dots(k.corners(bin, 3).map(([x, y]) => [x, y, 22])),
      parts.fill(onLeft(-20, bin.y + bin.d, 5, 40, 12), 'figure-recess'),
      line(onLeft(-20, bin.y + bin.d, 5, 40, 12), { tone: 'mid' }),
    ].join(''),
  }
}

/**
 * The drawing of the ticker.
 */
export const drawing = join([{ still: parts.bench(bench), moving: '' }, drawPrinter(), drawTape()])

/**
 * What the browser needs to move and to light it.
 */
export const ticker = {
  solids: {
    projection: P,
    boxes: [
      [[bench.x, bench.y, -12], [bench.x + bench.w, bench.y + bench.d, 0], 6],
      [
        [printer.x, printer.y, 0],
        [printer.x + printer.w, slot, printerTop],
      ],
      [
        [-24, slot, 0],
        [24, bin.y, tapeZ],
      ],
      [
        [bin.x, bin.y, 0],
        [bin.x + bin.w, bin.y + bin.d, 22],
      ],
    ] as [Point, Point, number?][],
    columns: [
      [printer.x + 72, printer.y + 42, 22, printerTop + 16],
      [...lamp, 17, printerTop + 4],
    ] as [number, number, number, number][],
    rounds: [
      { from: [...wheel], to: [wheel[0] + 5, wheel[1], wheel[2]], radius: 21 },
      { from: [...lamp, printerTop + 32], to: [...lamp, printerTop + 35], radius: 12 },
    ] as Round[],
  },
  length,
  lamp: [...lamp, printerTop + 11] as Point,
  wheel: [printer.x + printer.w + 10, wheel[1], wheel[2]] as Point,
}

export type TickerPlan = typeof ticker
