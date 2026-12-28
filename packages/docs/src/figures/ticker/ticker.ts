import { createQuery, type QueryEvent } from '@studiolambda/query'
import { iso, pathOf } from 'docs:figures/kit/iso-kit'
import {
  clamp,
  follow,
  follower,
  heatColor,
  openScene,
  openTour,
  type Color,
  type Frame,
  type Light,
} from 'docs:figures/scene'
import { type TickerPlan } from 'docs:figures/ticker/geometry'

/**
 * What the page can do with the figure.
 */
export interface Ticker {
  readonly ask: () => void
  readonly write: () => void
  readonly stop: () => void
}

const key = '/api/stations/7'

/** The width of a letter on the tape, and the space between two events. */
const letter = 6.7
const space = 26

const events: readonly (readonly [QueryEvent, Color])[] = [
  ['refetching', [0.55, 0.72, 1]],
  ['resolved', heatColor(0.9)],
  ['mutated', [0.42, 1, 0.62]],
]

/**
 * Runs the figure: a machine that prints each event of a key when the
 * library sends it.
 */
export function openTicker(
  stage: HTMLElement,
  { solids, length, lamp, wheel }: TickerPlan,
  report: (message: string) => void
): Ticker {
  const { projection } = solids
  const tape = stage.querySelector<SVGGElement>('[data-tape]')!
  const spokes = stage.querySelector<SVGPathElement>('[data-wheel]')!
  const moved = follower()
  const glow = follower()
  const words: { readonly element: SVGTextElement; readonly end: number }[] = []

  let printed = 0
  let color: Color = [1, 1, 1]
  let glowUntil = 0
  let bikes = 8

  const query = createQuery({
    async fetcher() {
      await new Promise((resolve) => setTimeout(resolve, 1500))

      return (bikes = bikes > 12 ? 5 : bikes + 3)
    },
  })

  /** Prints some words where the tape comes out. */
  function print(text: string) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', 'text')

    element.setAttribute('class', 'figure-print')
    element.setAttribute('x', String(length + printed + 6))
    element.textContent = text
    tape.append(element)
    printed += text.length * letter + space
    words.push({ element, end: length + printed })
  }

  const stops = events.map(([event, tint]) =>
    query.subscribe(key, event, function ({ detail }) {
      print(typeof detail === 'number' ? `${event} ${detail}` : event)
      color = tint
      glowUntil = performance.now() + 260
    })
  )

  function ask() {
    report('Someone asks. The key says so at once, and again when the answer is there.')
    void query.query(key, { fresh: true }).catch(() => undefined)
  }

  function write() {
    report('Someone writes. Whoever listens to the key hears the new value.')
    void query.mutate<number>(key, (count = bikes) => (bikes = Math.max(0, count - 1)))
  }

  function draw(frame: Frame): Light {
    const isOn = performance.now() < glowUntil

    follow(moved, printed, frame, 1.5)
    follow(glow, isOn ? 1 : 0, frame, isOn ? 0.22 : 1.4)
    tape.setAttribute('transform', `translate(${-moved.at.toFixed(2)} 0)`)

    if (words[0] !== undefined && words[0].end < moved.at) {
      words.shift()!.element.remove()
    }

    const turn = moved.at / 21

    spokes.setAttribute(
      'd',
      [0, 1, 2, 3, 4]
        .map((spoke) => turn + (spoke * Math.PI * 2) / 5)
        .map((angle) =>
          pathOf(
            [5, 17].map((radius) =>
              iso(
                [
                  wheel[0],
                  wheel[1] + Math.cos(angle) * radius,
                  wheel[2] + Math.sin(angle) * radius,
                ],
                projection
              )
            )
          )
        )
        .join('')
    )

    const power = 0.1 + clamp(glow.at, 0, 1.2)

    return {
      lamps: [{ at: [lamp[0], lamp[1], lamp[2] + 20], color, power: power * 3.4 }],
      rods: [{ from: lamp, to: [lamp[0], lamp[1], lamp[2] + 10], radius: 5.5, color, power }],
      glasses: [
        {
          at: [lamp[0], lamp[1]],
          radius: 12,
          bottom: lamp[2] - 7,
          top: lamp[2] + 34,
          color,
          power: power * 1.6,
        },
      ],
    }
  }

  const scene = openScene({ stage, solids, draw, sizes: { lamps: 1, rods: 1 } })
  const tour = openTour(scene, [
    [ask, 4400],
    [write, 3600],
    [write, 4200],
  ])

  return {
    ask: () => tour.touch(ask),
    write: () => tour.touch(write),
    stop() {
      tour.stop()
      scene.stop()
      stops.forEach((stop) => stop())
    },
  }
}
