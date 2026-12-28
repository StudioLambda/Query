import { createQuery } from '@studiolambda/query'
import { createLayer } from 'docs:figures/gl'
import { iso, pathOf, translateAlong, type Point3 } from 'docs:figures/kit/iso-kit'
import { fragment } from 'docs:figures/post/fragment'
import { type Post } from 'docs:figures/post/geometry'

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

interface Pulse {
  readonly reader: number
  readonly toCore: boolean
  readonly start: number
  readonly onArrive: () => void
}

const key = '/api/stations/7'
const lifetime = 6000
const pulseTime = 520
const outTime = 850
const workTime = 750
const backTime = 850
const dropTime = 420

/** A frame after a pause counts as this much, so that nothing jumps. */
const longestFrame = 1 / 30

/** How long the figure waits for a visitor before it goes on by itself. */
const patience = 14_000

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const ease = (value: number) => {
  const t = clamp(value)

  return t * t * (3 - 2 * t)
}
const wait = (time: number) => new Promise<void>((resolve) => setTimeout(resolve, time))

/**
 * Runs the figure. The cache is the real library, and everything that
 * moves follows what it does: the requests it starts, its events and the
 * lifetime of its answer.
 */
export function openOffice(
  stage: HTMLElement,
  post: Post,
  report: (report: OfficeReport) => void
): Office {
  const canvas = stage.querySelector('canvas')!
  const svg = stage.querySelector('svg')!
  const part = (name: string) => svg.querySelector(`[data-part='${name}']`)!
  const buttons = [...svg.querySelectorAll<SVGGElement>('[data-button]')]
  const leds = [...svg.querySelectorAll<SVGElement>('[data-led]')]
  const faces = [...svg.querySelectorAll<SVGGElement>('[data-face]')]
  const stillness = matchMedia('(prefers-reduced-motion: reduce)')
  const { projection, line, cables, core } = post

  const layer = createLayer({
    canvas,
    fragment,
    projection,
    view: [svg.viewBox.baseVal.width, svg.viewBox.baseVal.height],
    fixed: {
      uLow: post.low,
      uHigh: post.high,
      uColumns: post.columns,
      uCore: core,
      uWindows: post.windows,
    },
  })

  // ---- What happened -------------------------------------------------------

  let reads = 0
  let requests = 0
  let message = ''

  function say(next: string) {
    message = next
    report({ reads, requests, message })
  }

  // ---- The library, with a pretend server ----------------------------------

  /** The bikes at the station, as the server knows them. */
  let bikes = 8
  let flight: { readonly start: number; isLate: boolean } | undefined

  async function fetcher() {
    requests += 1
    flight = { start: performance.now(), isLate: false }

    const current = flight
    const changes = [0, 3, -2, 4, -3, 1]

    await wait(outTime + workTime)

    const answer = (bikes = Math.max(2, bikes + (changes[(requests - 1) % changes.length] ?? 0)))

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
      spread(Number(detail))
    }),
    query.subscribe<number>(key, 'mutated', function ({ detail }) {
      spread(Number(detail))
    }),
  ]

  // ---- What moves ----------------------------------------------------------

  const pulses = new Set<Pulse>()
  const presses = [0, 0, 0]
  const glows = [0, 0, 0]
  const shown = ['–', '–', '–']
  let changedAt = -1e9

  function send(reader: number, toCore: boolean, onArrive: () => void) {
    if (stillness.matches) {
      onArrive()

      return
    }

    pulses.add({ reader, toCore, onArrive, start: performance.now() })
  }

  /**
   * Turns the number of a reader, like a flap.
   */
  function show(reader: number, value: number) {
    const next = String(value)
    const [first, second] = faces[reader]!.querySelectorAll('text')

    glows[reader] = 1

    if (shown[reader] === next || !first || !second) {
      return
    }

    shown[reader] = next
    first.after(second)
    second.textContent = next
    second.setAttribute('y', '0')
    first.setAttribute('y', '40')
    faces[reader]!.append(first)

    if (!stillness.matches) {
      const timing = { duration: 420, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }

      second.animate([{ transform: 'translateY(-34px)' }, { transform: 'none' }], timing)
      first.animate([{ transform: 'translateY(-40px)' }, { transform: 'translateY(-6px)' }], timing)
    }
  }

  /**
   * Sends a value from the cache to every reader.
   */
  function spread(value: number) {
    changedAt = performance.now()
    cables.forEach((_, reader) => send(reader, false, () => show(reader, value)))
  }

  function tell(isKnown: boolean, isFresh: boolean) {
    if (isKnown && isFresh) {
      say('Still warm, so the cache answers at once. Nothing goes to the server.')
    } else if (flight !== undefined) {
      say('A request is already on its way, so this one shares it.')
    } else if (isKnown) {
      say('It went cold. The old number shows at once, while a new one is on its way.')
    } else {
      say('The cache is empty, so a capsule goes to the server.')
    }
  }

  function ask(reader: number) {
    presses[reader] = 1

    send(reader, true, function () {
      const expiration = query.expiration(key)
      const isKnown = expiration !== undefined

      reads += 1
      tell(isKnown, isKnown && expiration.getTime() > Date.now())

      const answer = query.query<number>(key)

      report({ reads, requests, message })

      // Without a value it waits, and the answer reaches every reader anyway.
      if (isKnown) {
        void answer.then((value) => send(reader, false, () => show(reader, value)))
      }

      void answer.catch(() => undefined)
    })
  }

  async function take() {
    presses[1] = 1

    if (flight !== undefined) {
      flight.isLate = true
    }

    const pending = flight !== undefined

    bikes = Math.max(0, bikes - 1)
    await query.mutate<number>(key, (count = bikes + 1) => Math.max(0, count - 1), {
      expiration: () => lifetime,
    })
    say(
      pending
        ? 'You took a bike. The answer still on its way left before that, so it will not count.'
        : 'You took a bike. Every reader knows, before any server does.'
    )
  }

  // ---- The tour, until someone takes over ----------------------------------

  let isVisible = false
  let isStopped = false
  let touchedAt = -1e9

  /** Waits, and tells whether the tour may go on. */
  async function pause(time: number): Promise<boolean> {
    await wait(time)

    if (isStopped) {
      return false
    }

    return isVisible && performance.now() - touchedAt > patience ? true : pause(300)
  }

  async function tour() {
    while (await pause(700)) {
      ask(0)
      await wait(260)
      ask(1)
      await wait(260)
      ask(2)

      // Someone who wants stillness gets one answer, and the buttons.
      if (stillness.matches || !(await pause(6200))) return
      ask(2)
      if (!(await pause(6400))) return
      ask(0)
      if (!(await pause(5600))) return
      void take()
      if (!(await pause(7000))) return
      ask(1)
      await wait(1500)
      if (!(await pause(0))) return
      void take()
      if (!(await pause(7400))) return
    }
  }

  // ---- Every frame ---------------------------------------------------------

  const lengths = line.map((point, index) => {
    const last = line[index - 1] ?? point

    return Math.hypot(point[0] - last[0], point[1] - last[1], point[2] - last[2])
  })
  const total = lengths.reduce((sum, length) => sum + length, 0)

  function pointOn(points: readonly Point3[], share: number): Point3 {
    const place = clamp(share) * (points.length - 1)
    const index = Math.min(points.length - 2, Math.floor(place))
    const [from, to] = [points[index]!, points[index + 1]!]
    const rest = place - index

    return [
      from[0] + (to[0] - from[0]) * rest,
      from[1] + (to[1] - from[1]) * rest,
      from[2] + (to[2] - from[2]) * rest,
    ]
  }

  /** Where the line leaves the glass, as a share of its length. */
  const neck = 62 / total
  const long = 15 / total

  /**
   * Where the capsule is, how bright it is, and whether it brings an answer.
   */
  function readFlight(now: number) {
    if (flight === undefined) {
      return undefined
    }

    const age = now - flight.start

    if (age < outTime) {
      return {
        share: neck + (1 - neck) * ease(age / outTime),
        power: 0.55 * ease(age / 160),
        warm: 0,
      }
    }

    if (age < outTime + workTime) {
      return undefined
    }

    const back = age - outTime - workTime
    const fade = flight.isLate ? 1 - 0.75 * ease(back / backTime) : 1

    if (back < backTime) {
      return {
        share: 1 - (1 - neck) * ease(back / backTime),
        power: 1.05 * ease(back / 180) * fade,
        warm: 1,
      }
    }

    const drop = (back - backTime) / dropTime

    return flight.isLate
      ? { share: neck, power: 0.25 * (1 - ease(drop)), warm: 1 }
      : { share: neck * (1 - clamp(drop) ** 2), power: 1.05, warm: 1 }
  }

  let frame = 0
  let last = 0
  let clock = 0
  let heat = 0
  let slow = 0
  let density = Math.min(1.5, window.devicePixelRatio || 1)

  const traveller = part('traveller')
  const seat = part('seat')
  const life = part('life')
  const { scale } = projection

  /** A capsule as a line with round ends, for the drawing under the light. */
  const shell = (from: Point3, to: Point3, opacity: number) => {
    const d = pathOf([iso(from, projection), iso(to, projection)])
    const width = 13 * scale * Math.sqrt(1.6)

    return `<g opacity="${opacity.toFixed(2)}"><path class="post-shell" d="${d}" stroke-width="${width}"/><path class="post-shell-inside" d="${d}" stroke-width="${width - 1.6}"/></g>`
  }

  function draw(now: number) {
    const dt = last === 0 ? 1 / 60 : Math.min((now - last) / 1000, longestFrame)

    last = now
    clock += dt

    const calm = stillness.matches
    const left = ((query.expiration(key)?.getTime() ?? 0) - Date.now()) / lifetime
    const isKnown = query.expiration(key) !== undefined
    const target = isKnown ? 0.06 + 0.94 * clamp(left) ** 0.8 : 0

    heat = calm ? target : heat + (target - heat) * (1 - Math.exp(-dt / 0.12))

    const change = (now - changedAt) / 1000
    const flash = calm || change < 0 ? 0 : ease(change / 0.07) * Math.exp(-change / 0.28)
    const moving = calm ? undefined : readFlight(now)
    const isDropping = moving !== undefined && moving.share < neck && moving.warm === 1

    // The old answer sinks while the new one falls.
    const sink = isDropping ? ease(1 - moving.share / neck) : 0
    const seatZ = core[2] + 13 - sink * 24
    const seatPower = isKnown ? 1 - sink : 0

    seat.innerHTML = isKnown
      ? shell([core[0], core[1], seatZ], [core[0], core[1], seatZ + 17], 1 - sink)
      : ''

    let tail: Point3 = [0, 0, 0]
    let head: Point3 = [0, 0, 0]

    if (moving !== undefined) {
      tail = pointOn(line, moving.share - long / 2)
      head = pointOn(line, moving.share + long / 2)
      traveller.innerHTML = shell(tail, head, clamp(moving.power * 1.6))
    } else if (traveller.innerHTML !== '') {
      traveller.innerHTML = ''
    }

    // The ring around the glass is the lifetime that is left.
    life.setAttribute(
      'd',
      pathOf(
        Array.from({ length: 73 }, (_, step) => {
          const turn = -Math.PI * 0.75 + (step / 72) * Math.PI * 2 * clamp(left)

          return iso(
            [core[0] + Math.cos(turn) * 34, core[1] + Math.sin(turn) * 34, core[2]],
            projection
          )
        })
      )
    )
    life.setAttribute('opacity', left > 0.004 ? '1' : '0')

    // The server works while the capsule is inside.
    const age = flight === undefined ? -1 : now - flight.start
    const works = calm
      ? Number(flight !== undefined)
      : ease((age - outTime + 100) / 150) * (1 - ease((age - outTime - workTime + 60) / 200))

    leds.forEach(function (led, index) {
      const blink = Math.sin(clock * (9 + (index % 5) * 3.1) + index * 2.3) > 0.1 ? 1 : 0.25

      led.style.opacity = String(index % 3 === 0 ? 0.75 : 0.18 + works * blink * 0.82)
    })

    // Pulses in the cables.
    const lights: number[] = []

    for (const pulse of pulses) {
      const share = (now - pulse.start) / pulseTime

      if (share >= 1) {
        pulses.delete(pulse)
        pulse.onArrive()
      } else if (lights.length < 36 && share >= 0) {
        const place = ease(share) * 0.94 + 0.03
        const [x, y, z] = pointOn(cables[pulse.reader]!, pulse.toCore ? place : 1 - place)

        lights.push(x, y, z + 2, ease(share * 8) * ease((1 - share) * 8) * (pulse.toCore ? 0.6 : 1))
      }
    }

    while (lights.length < 36) {
      lights.push(0, 0, 0, 0)
    }

    buttons.forEach(function (button, index) {
      presses[index] = calm ? 0 : presses[index]! * Math.exp(-dt / 0.13)
      button.setAttribute('transform', translateAlong(projection, [0, 0, -3.4 * presses[index]!]))
      glows[index] = calm ? 0 : glows[index]! * Math.exp(-dt / 0.55)
    })

    if (layer !== null) {
      const power = seatPower * (0.1 + 0.95 * heat ** 1.3 + flash * 0.9)
      const breath = calm ? 1 : 0.97 + 0.03 * Math.sin(clock * 5.3) * Math.sin(clock * 3.1)
      const warm = [1, 0.36 + 0.38 * heat, 0.08 + 0.34 * heat ** 2]
      const flying = moving?.warm === 1 ? [1, 0.72, 0.42] : [0.5, 0.64, 0.9]
      const lamp = (color: readonly number[], by: number) => color.map((channel) => channel * by)
      const blink = works * (0.7 + 0.3 * Math.sin(clock * 31))

      layer.draw({
        uTime: calm ? 0.8 : clock,
        uSeat: [seatZ, heat, flash, seatPower],
        uTail: [...tail, moving?.power ?? 0],
        uHead: [...head, moving?.warm ?? 0],
        uPulses: lights,
        uShow: glows,
        uLamps: [
          ...[core[0], core[1], seatZ + 9, 6],
          ...[(tail[0] + head[0]) / 2, (tail[1] + head[1]) / 2, (tail[2] + head[2]) / 2, 5],
          ...[0, 1, 2].flatMap((reader) => [
            post.windows[reader * 3]!,
            post.windows[reader * 3 + 1]! + 14,
            22,
            6,
          ]),
          ...[post.low[3]! + 24, post.high[4]! + 12, 44, 6],
        ],
        uColors: [
          ...lamp(warm, power * breath * 3.6),
          ...lamp(flying, (moving?.power ?? 0) * 2.2),
          ...glows.flatMap((glow) => lamp([1, 0.6, 0.3], glow * 0.7)),
          ...lamp([0.45, 0.85, 0.6], blink * 0.55),
        ],
      })
    }

    // A slow device gets fewer pixels before it gets fewer frames.
    slow = dt > 0.024 ? slow + 1 : Math.max(0, slow - 0.5)

    if (slow > 40 && density > 0.6) {
      density *= 0.75
      slow = 0
      layer?.setDensity(density)
    }
  }

  function loop(now: number) {
    draw(now)
    frame = isVisible ? requestAnimationFrame(loop) : 0
  }

  const observer = new IntersectionObserver(
    function (entries) {
      isVisible = entries.at(-1)?.isIntersecting ?? false

      if (isVisible && frame === 0) {
        last = 0
        frame = requestAnimationFrame(loop)
      }
    },
    { rootMargin: '80px 0px' }
  )

  observer.observe(stage)
  stage.toggleAttribute('data-gl', layer !== null)
  void tour()

  const byHand =
    <T extends readonly unknown[]>(action: (...values: T) => void) =>
    (...values: T) => {
      touchedAt = performance.now()
      action(...values)
    }

  return {
    ask: byHand(ask),
    askAll: byHand(() => cables.forEach((_, reader) => ask(reader))),
    take: byHand(() => void take()),
    stop() {
      isStopped = true
      stops.forEach((stop) => stop())
      observer.disconnect()
      cancelAnimationFrame(frame)
    },
  }
}
