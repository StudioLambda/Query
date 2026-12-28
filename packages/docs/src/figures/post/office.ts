import { createQuery } from '@studiolambda/query'
import { iso, pathOf, translateAlong, type Point3 } from 'docs:figures/kit/iso-kit'
import { type OfficePlan } from 'docs:figures/post/geometry'
import { openFaces, sparkOn, type Pulse } from 'docs:figures/readers'
import {
  clamp,
  ease,
  follow,
  follower,
  heatColor,
  lengthOf,
  mix,
  openScene,
  openTour,
  placeCapsule,
  pointOn,
  type Frame,
  type Light,
  type Rod,
} from 'docs:figures/scene'

/**
 * What the figure tells the page.
 */
export interface OfficeReport {
  readonly reads: number
  readonly requests: number
  readonly message: string
}

/**
 * What the page can do with the figure.
 */
export interface Office {
  readonly ask: (reader: number) => void
  readonly askAll: () => void
  readonly take: () => void
  readonly stop: () => void
}

const key = '/api/stations/7'
const lifetime = 6000
const pulseTime = 760
const outTime = 1250
const workTime = 700
const backTime = 1250
const dropTime = 620

const cool = [0.62, 0.76, 1] as const
const hot = heatColor(1)

const wait = (time: number) => new Promise<void>((resolve) => setTimeout(resolve, time))

/**
 * Runs the figure. The cache is the real library, and everything that
 * moves follows what it does: the requests it starts, its events and the
 * lifetime of its answer.
 */
export function openOffice(
  stage: HTMLElement,
  plan: OfficePlan,
  report: (report: OfficeReport) => void
): Office {
  const { route, cables, core, windows, leds: ledsAt, solids } = plan
  const { projection } = solids
  const find = (name: string) => stage.querySelector<SVGElement>(`[data-${name}='0']`)!
  const leds = [...stage.querySelectorAll<SVGElement>('[data-led]')]
  const traveller = find('traveller')
  const seat = find('seat')
  const life = find('life')
  const faces = openFaces(stage)

  let reads = 0
  let requests = 0
  let message = ''

  function say(next = message) {
    message = next
    report({ reads, requests, message })
  }

  // The library, with a pretend server.

  /** The bikes at the station, as the server knows them. */
  let bikes = 8
  let flight: { readonly start: number; isLate: boolean } | undefined

  async function fetcher() {
    const current = { start: performance.now(), isLate: false }
    const change = [0, 3, -2, 4, -3, 1][requests % 6] ?? 0

    requests += 1
    flight = current
    await wait(outTime + workTime)

    const answer = (bikes = Math.max(2, bikes + change))

    await wait(backTime + dropTime)
    flight = undefined

    if (current.isLate) {
      say('That answer left before the change, so the cache set it aside.')
    }

    return answer
  }

  const query = createQuery({ fetcher, expiration: () => lifetime })

  const stops = [
    query.subscribe<number>(key, 'resolved', function ({ detail }) {
      say('One answer came back, and every reader has it.')
      // What just landed is as warm as it gets.
      Object.assign(heat, follower(1))
      spread(Number(detail))
    }),
    query.subscribe<number>(key, 'mutated', ({ detail }) => spread(Number(detail))),
  ]

  // What moves.

  const pulses = new Set<Pulse & { readonly reader: number; readonly isAsking: boolean }>()
  const heat = follower()
  const left = follower()
  const work = follower()
  const flash = follower()
  let flashUntil = 0

  function send(reader: number, isAsking: boolean, onArrive: () => void) {
    pulses.add({ reader, isAsking, onArrive, start: performance.now() })
  }

  /** Sends a value from the cache to every reader. */
  function spread(value: number) {
    flashUntil = performance.now() + 160
    cables.forEach((_, reader) => send(reader, false, () => faces.show(reader, String(value))))
  }

  function ask(reader: number) {
    faces.press(reader)

    send(reader, true, function () {
      const expiration = query.expiration(key)
      const isFresh = expiration !== undefined && expiration.getTime() > Date.now()

      reads += 1

      if (isFresh) {
        say('Still warm, so the cache answers at once. Nothing goes to the server.')
      } else if (flight !== undefined) {
        say('A request is already on its way, so this one shares it.')
      } else if (expiration !== undefined) {
        say('It went cold. The old number shows at once, while a new one is on its way.')
      } else {
        say('The cache is empty, so a capsule goes to the server.')
      }

      const answer = query.query<number>(key).catch(() => undefined)

      say()

      // Without a value it waits, and the answer reaches every reader anyway.
      if (expiration !== undefined) {
        void answer.then((value) =>
          send(reader, false, () => faces.show(reader, String(value ?? '–')))
        )
      }
    })
  }

  function take() {
    const isPending = flight !== undefined

    faces.press(1)
    bikes = Math.max(0, bikes - 1)

    if (flight !== undefined) {
      flight.isLate = true
    }

    void query.mutate<number>(key, (count = bikes + 1) => Math.max(0, count - 1), {
      expiration: () => lifetime,
    })
    say(
      isPending
        ? 'You took a bike. The answer still on its way left before that, so it will not count.'
        : 'You took a bike. Every reader knows, before any server does.'
    )
  }

  // Every frame.

  const total = lengthOf(route)
  const half = 8.5 / total
  /** The middle of the capsule on its seat, and where the line leaves the glass. */
  const seated = 6.5 / total
  const neck = 72 / total

  /** Where the capsule is, and how much light it gives. */
  function readFlight(now: number) {
    if (flight === undefined) {
      return undefined
    }

    const age = now - flight.start

    if (age < outTime) {
      const share = ease(age / outTime)

      return { share: mix(neck, 1.04, share), power: 0.55 * ease(age / 260), isBack: false }
    }

    const back = age - outTime - workTime

    if (back < 0) {
      return undefined
    }

    if (flight.isLate) {
      return {
        share: mix(1.04, neck, ease(back / backTime)),
        power: mix(1.05, 0, ease(back / (backTime + dropTime))),
        isBack: true,
      }
    }

    return {
      share: mix(1.04, seated, ease(back / (backTime + dropTime))),
      power: 1.05,
      isBack: true,
    }
  }

  function draw(frame: Frame): Light {
    const now = performance.now()
    const { clock, isCalm } = frame
    const expiration = query.expiration(key)
    const isKnown = expiration !== undefined
    const rest = isKnown ? clamp((expiration.getTime() - Date.now()) / lifetime) : 0

    follow(heat, isKnown ? 0.06 + 0.94 * rest ** 0.8 : 0, frame, 0.3)
    follow(left, rest, frame, 0.35)
    follow(flash, !isCalm && now < flashUntil ? 1 : 0, frame, now < flashUntil ? 0.16 : 0.6)

    const moving = isCalm ? undefined : readFlight(now)
    const isDropping = moving?.isBack === true && moving.share < neck
    // The old answer sinks while the new one falls.
    const sink = isDropping ? ease(((neck - moving.share) / (neck - seated)) * 1.4) : 0
    const known = isKnown ? 1 - sink : 0
    const breath = isCalm ? 1 : 1 + 0.025 * Math.sin(clock * 2.1)
    const warmth = heat.at ** 1.3
    const color = heatColor(heat.at)
    const z = 22 - sink * 26
    const resting: Rod = {
      from: [...core, z],
      to: [...core, z + 17],
      radius: 6.5,
      color,
      power: known * (0.1 + 0.95 * warmth + flash.at * 0.5) * breath,
    }
    const rods: Rod[] = [resting]

    placeCapsule(seat, projection, resting, known)

    if (moving === undefined) {
      traveller.setAttribute('opacity', '0')
    } else {
      const flying: Rod = {
        from: pointOn(route, moving.share - half),
        to: pointOn(route, moving.share + half),
        radius: 6.5,
        color: moving.isBack ? hot : cool,
        // It goes dark inside the server.
        power: moving.power * (1 - ease((moving.share - 0.93) / 0.09)),
      }

      rods.push(flying)
      placeCapsule(traveller, projection, flying, clamp(flying.power * 1.8))
    }

    // The ring around the glass is the lifetime that is left.
    life.setAttribute('opacity', String(clamp(left.at * 40)))
    life.setAttribute(
      'd',
      pathOf(
        Array.from({ length: 73 }, function (_, step) {
          const turn = -Math.PI * 0.75 + (step / 72) * Math.PI * 2 * clamp(left.at)

          return iso([core[0] + Math.cos(turn) * 34, core[1] + Math.sin(turn) * 34, 10], projection)
        })
      )
    )

    // The server works while the capsule is inside.
    const age = flight === undefined ? -1 : now - flight.start

    follow(work, age > outTime - 200 && age < outTime + workTime ? 1 : 0, frame, 0.25)
    leds.forEach(function (led, index) {
      const wave = 0.5 + 0.5 * Math.sin(clock * (5 + (index % 5) * 1.7) + index * 2.3)

      led.style.opacity = (index % 3 === 0 ? 0.7 : 0.16 + work.at * wave * 0.84).toFixed(2)
    })

    for (const pulse of pulses) {
      const share = isCalm ? 1 : (now - pulse.start) / pulseTime

      if (share >= 1) {
        pulses.delete(pulse)
        pulse.onArrive()
      } else {
        rods.push(
          sparkOn(cables[pulse.reader]!, share, pulse.isAsking, pulse.isAsking ? cool : hot)
        )
      }
    }

    const glows = faces.draw(frame, projection, translateAlong)
    const middle = ({ from, to }: Rod): Point3 => [
      (from[0] + to[0]) / 2,
      (from[1] + to[1]) / 2,
      (from[2] + to[2]) / 2,
    ]
    const flying = moving === undefined ? undefined : rods[1]

    return {
      rods,
      lamps: [
        { at: middle(resting), color, power: resting.power * 3.4 },
        { at: ledsAt, color: [0.45, 0.85, 0.6], power: work.at * 0.45 },
        ...glows.map((power, reader) => ({
          at: [windows[reader]![0], windows[reader]![1] + 14, 22] as Point3,
          color: [1, 0.6, 0.3] as const,
          power: power * 0.7,
        })),
        ...(flying === undefined
          ? []
          : [
              {
                at: middle(flying),
                color: flying.color,
                power: flying.power * mix(2.4, 3.4, sink),
              },
            ]),
      ],
      glasses: [{ at: core, radius: 23, bottom: 18, top: 78, color, power: resting.power }],
      panels: windows.map((at, reader) => [at, glows[reader]!] as const),
    }
  }

  const scene = openScene({
    stage,
    solids,
    draw,
    sizes: { lamps: 6, rods: 11 },
    panelSize: [25, 15],
  })

  const askAll = () => cables.forEach((_, reader) => setTimeout(ask, reader * 240, reader))
  const tour = openTour(scene, [
    [askAll, 7200],
    [() => ask(2), 6400],
    [() => ask(0), 7000],
    [take, 7200],
    [() => ask(1), 1900],
    [take, 9000],
  ])

  return {
    ask: (reader) => tour.touch(() => ask(reader)),
    askAll: () => tour.touch(askAll),
    take: () => tour.touch(take),
    stop() {
      tour.stop()
      scene.stop()
      stops.forEach((stop) => stop())
    },
  }
}
