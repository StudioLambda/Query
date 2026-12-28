import { createQuery, type Configuration } from '@studiolambda/query'
import { iso, pathOf, translateAlong, type Point3 } from 'docs:figures/kit/iso-kit'
import { type LampsPlan } from 'docs:figures/lamps/geometry'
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
  type Lamp,
  type Light,
  type Rod,
} from 'docs:figures/scene'

/**
 * What the figure tells the page.
 */
export interface LampsReport {
  /**
   * How old the answer is, in seconds.
   */
  readonly age: number
  readonly message: string
}

/**
 * What the page can do with the figure.
 */
export interface Lamps {
  readonly setAge: (age: number) => void
  readonly read: () => void
  readonly stop: () => void
}

const key = '/api/stations/7'

/** The lifetime that Query gives to an answer, in seconds. */
const lifetime = 2

const outTime = 1150
const workTime = 350
const backTime = 1700
const pulseTime = 560

const cool = [0.62, 0.76, 1] as const
const hot = heatColor(1)

const policies: readonly Configuration[] = [{}, { stale: false }, { fresh: true }]

/**
 * Runs the figure: the same read under three policies, each with a cache
 * of its own that holds an answer of the same age.
 */
export function openLamps(
  stage: HTMLElement,
  { solids, stations }: LampsPlan,
  report: (report: LampsReport) => void
): Lamps {
  const { projection } = solids
  const find = (name: string, index: number) =>
    stage.querySelector<SVGElement>(`[data-${name}='${index}']`)!
  const leds = [...stage.querySelectorAll<SVGElement>('[data-led]')]
  const faces = openFaces(stage)
  const pulses = new Set<
    Pulse & { readonly station: number; readonly isAsking: boolean; readonly run: number }
  >()

  let age = 0.8
  /** Changes when the age does, so that what was under way no longer counts. */
  let run = 0
  let timer: ReturnType<typeof setTimeout>

  const caches = stations.map(function ({ route, x, cable, window }, station) {
    let flight: { readonly start: number; readonly run: number } | undefined
    let isNew = false

    async function fetcher() {
      const current = { start: performance.now(), run }

      flight = current
      await new Promise((resolve) => setTimeout(resolve, outTime + workTime + backTime))

      if (flight === current) {
        flight = undefined
      }

      return 11
    }

    const query = createQuery({ ...policies[station], fetcher })
    const heat = follower()
    const left = follower()
    const work = follower()
    const fade = follower()
    const total = lengthOf(route)

    function send(isAsking: boolean, onArrive: () => void) {
      pulses.add({ station, isAsking, onArrive, run, start: performance.now() })
    }

    const show = (value: number) => send(false, () => faces.show(station, String(value)))

    query.subscribe<number>(key, 'resolved', function ({ detail }) {
      isNew = true
      Object.assign(heat, follower(1))
      show(Number(detail))
    })

    return {
      x,
      cable,
      window,
      heat,
      left,
      work,
      fade,
      route,
      half: 8.5 / total,
      seated: 6.5 / total,
      neck: 72 / total,
      isNew: () => isNew,
      flight: () => flight,

      /** Goes back to the answer as it was. */
      reset() {
        isNew = false
        faces.show(station, '–')
      },

      /** Reads the key when the pulse arrives, with an answer of this age. */
      read() {
        faces.press(station)
        send(true, function () {
          let isAtOnce = true

          query.hydrate(key, 8, { expiration: () => (lifetime - age) * 1000 })
          void query
            .query<number>(key)
            .then((value) => isAtOnce && show(value))
            .catch(() => undefined)
          setTimeout(() => (isAtOnce = false))
        })
      },
    }
  })

  function read() {
    clearTimeout(timer)
    caches.forEach((cache, station) => setTimeout(cache.read, station * 130))
    report({
      age,
      message:
        age < lifetime
          ? 'Still fresh. The first two show 8 and ask nobody. Only the third goes to the server.'
          : 'Past its lifetime. The first shows 8 and asks again, the second waits for the new answer, and the third would have asked anyway.',
    })
  }

  function setAge(next: number) {
    age = next
    run += 1
    caches.forEach(({ reset }) => reset())
    report({ age, message: `An answer from ${next.toFixed(1)} seconds ago.` })
    clearTimeout(timer)
    timer = setTimeout(read, 900)
  }

  function draw(frame: Frame): Light {
    const now = performance.now()
    const { clock, isCalm } = frame
    const rods: Rod[] = []
    const lights: Lamp[] = []

    const glasses = caches.map(function (cache, station) {
      const { x, route, half, seated, neck, heat, left, work, fade } = cache
      const flight = cache.flight()
      const rest = cache.isNew() ? 1 : clamp(1 - age / lifetime)

      follow(heat, 0.06 + 0.94 * rest ** 0.8, frame, 0.35)
      follow(left, rest, frame, 0.35)

      const time = flight === undefined ? -1 : now - flight.start
      const isLive = flight?.run === run
      const back = time - outTime - workTime
      const isBack = back >= 0

      follow(fade, isLive ? 1 : 0, frame, isLive ? 0.05 : 0.4)
      follow(work, isLive && time > outTime - 150 && !isBack ? 1 : 0, frame, 0.25)

      const share = isBack
        ? mix(1.04, seated, ease(back / backTime))
        : mix(neck, 1.04, ease(time / outTime))
      const isOut = !isCalm && flight !== undefined
      const sink = isOut && isBack && isLive ? ease(((neck - share) / (neck - seated)) * 1.4) : 0
      const color = heatColor(heat.at)
      const z = 22 - sink * 26
      const breath = isCalm ? 1 : 1 + 0.025 * Math.sin(clock * 2.1 + station)
      const resting: Rod = {
        from: [x, 0, z],
        to: [x, 0, z + 17],
        radius: 6.5,
        color,
        power: (1 - sink) * (0.1 + 0.95 * heat.at ** 1.3) * breath,
      }

      rods.push(resting)
      lights.push({ at: [x, 0, z + 9], color, power: resting.power * 2.7 })
      placeCapsule(find('seat', station), projection, resting, 1 - sink)

      const life = find('life', station)

      life.setAttribute('opacity', String(clamp(left.at * 40)))
      life.setAttribute(
        'd',
        pathOf(
          Array.from({ length: 61 }, function (_, step) {
            const turn = -Math.PI * 0.75 + (step / 60) * Math.PI * 2 * clamp(left.at)

            return iso([x + Math.cos(turn) * 34, Math.sin(turn) * 34, 10], projection)
          })
        )
      )

      if (isOut) {
        const flying: Rod = {
          from: pointOn(route, share - half),
          to: pointOn(route, share + half),
          radius: 6.5,
          color: isBack ? hot : cool,
          power:
            (isBack ? 1.05 : 0.55 * ease(time / 260)) * (1 - ease((share - 0.84) / 0.1)) * fade.at,
        }

        rods.push(flying)
        placeCapsule(find('traveller', station), projection, flying, clamp(flying.power * 1.8))
        lights.push({
          at: pointOn(route, share),
          color: flying.color,
          power: flying.power * mix(1.9, 2.7, sink),
        })
      } else {
        find('traveller', station).setAttribute('opacity', '0')
      }

      return {
        at: [x, 0] as const,
        radius: 23,
        bottom: 18,
        top: 78,
        color,
        power: resting.power,
      }
    })

    leds.forEach(function (led, index) {
      const { work } = caches[Number(led.dataset.led)]!
      const wave = 0.5 + 0.5 * Math.sin(clock * (5 + (index % 5) * 1.7) + index * 2.3)

      led.style.opacity = (index % 3 === 0 ? 0.7 : 0.16 + work.at * wave * 0.84).toFixed(2)
    })

    for (const pulse of pulses) {
      const share = isCalm ? 1 : (now - pulse.start) / pulseTime

      if (pulse.run !== run) {
        pulses.delete(pulse)
      } else if (share >= 1) {
        pulses.delete(pulse)
        pulse.onArrive()
      } else {
        const { cable } = caches[pulse.station]!

        rods.push(sparkOn(cable, share, pulse.isAsking, pulse.isAsking ? cool : hot))
      }
    }

    const glows = faces.draw(frame, projection, translateAlong)

    return {
      rods,
      glasses,
      lamps: lights,
      panels: caches.map(({ window }, station): [Point3, number] => [window, glows[station]!]),
    }
  }

  const scene = openScene({
    stage,
    solids,
    draw,
    sizes: { lamps: 6, rods: 10 },
    panelSize: [25, 15],
  })
  const tour = openTour(scene, [
    [() => setAge(0.8), 7600],
    [() => setAge(3.2), 8600],
  ])

  return {
    setAge: (age) => tour.touch(() => setAge(age)),
    read: () => tour.touch(() => setAge(age)),
    stop() {
      clearTimeout(timer)
      tour.stop()
      scene.stop()
    },
  }
}
