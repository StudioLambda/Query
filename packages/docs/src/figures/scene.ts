import { createLayer } from 'docs:figures/gl'
import { iso, pathOf, type Point3, type Projection } from 'docs:figures/kit/iso-kit'
import { lightGlsl } from 'docs:figures/light'

export type Color = readonly [red: number, green: number, blue: number]

/**
 * The solids of a drawing, for the light.
 */
export interface Solids {
  readonly projection: Projection

  /**
   * Two corners of each box, and how round it is.
   */
  readonly boxes: readonly (readonly [low: Point3, high: Point3, corner?: number])[]
  readonly columns: readonly (readonly [x: number, y: number, radius: number, height: number])[]
  readonly rounds: readonly Round[]
}

/**
 * A solid with a round section: a cylinder, or a capsule.
 */
export interface Round {
  readonly from: Point3
  readonly to: Point3
  readonly radius: number
  readonly isCapsule?: boolean
}

/**
 * Something that lights the solids around it.
 */
export interface Lamp {
  readonly at: Point3
  readonly color: Color
  readonly power: number
}

/**
 * Something that glows: a capsule, or a spark with a tail behind it.
 */
export interface Rod {
  readonly from: Point3
  readonly to: Point3
  readonly radius: number
  readonly color: Color
  readonly power: number
  readonly isSpark?: boolean
}

/**
 * A round glass over something that glows.
 */
export interface Glass {
  readonly at: readonly [x: number, y: number]
  readonly radius: number
  readonly bottom: number
  readonly top: number
  readonly color: Color
  readonly power: number
}

/**
 * All the light of one frame.
 */
export interface Light {
  readonly lamps: readonly Lamp[]
  readonly rods: readonly Rod[]
  readonly glasses?: readonly Glass[]

  /**
   * Windows: the middle of each, and how much it glows.
   */
  readonly panels?: readonly (readonly [at: Point3, power: number])[]
}

/**
 * The time of a frame, in seconds.
 */
export interface Frame {
  readonly step: number
  readonly clock: number

  /**
   * Whether the visitor asked for less motion.
   */
  readonly isCalm: boolean
}

/**
 * What a scene needs.
 */
export interface SceneOptions {
  readonly stage: HTMLElement
  readonly solids: Solids
  readonly sizes: { readonly lamps: number; readonly rods: number }

  /**
   * Half of the width and the height of a window.
   */
  readonly panelSize?: readonly [number, number]

  /**
   * Moves the drawing, and returns its light.
   */
  readonly draw: (frame: Frame) => Light
}

/**
 * Runs a figure while someone can see it.
 */
export interface Scene {
  readonly isVisible: () => boolean
  readonly stop: () => void
}

/** A frame after a pause counts as this much, so that nothing jumps. */
const longestFrame = 1 / 30

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value))

export const mix = (from: number, to: number, share: number) => from + (to - from) * share

/**
 * Starts and stops without a jolt: the speed and its change are both zero
 * at the two ends.
 */
export function ease(value: number) {
  const t = clamp(value)

  return t * t * t * (t * (t * 6 - 15) + 10)
}

/**
 * Follows a number as a spring that never goes past it.
 */
export interface Follower {
  at: number
  speed: number
}

export const follower = (at = 0): Follower => ({ at, speed: 0 })

/**
 * Moves a follower. It gets most of the way in `seconds`.
 */
export function follow(state: Follower, target: number, { step, isCalm }: Frame, seconds: number) {
  if (isCalm) {
    state.at = target
    state.speed = 0

    return target
  }

  // The exact answer for a critical spring, at any frame rate.
  const pull = 2 / seconds
  const gap = state.at - target
  const push = (state.speed + pull * gap) * step
  const fade = Math.exp(-pull * step)

  state.speed = (state.speed - pull * push) * fade
  state.at = target + (gap + push) * fade

  return state.at
}

/**
 * The color of something hot. At zero it is an ember.
 */
export function heatColor(heat: number): Color {
  const low = clamp(heat / 0.45)
  const high = clamp((heat - 0.4) / 0.6)

  return [
    mix(mix(0.55, 1, low), 1, high),
    mix(mix(0.07, 0.36, low), 0.74, high),
    mix(mix(0.01, 0.08, low), 0.44, high),
  ]
}

/**
 * A place on a route, as a share of its length. Before its start and after
 * its end it goes on straight.
 */
export function pointOn(route: readonly Point3[], share: number): Point3 {
  const place = share * (route.length - 1)
  const index = clamp(Math.floor(place), 0, route.length - 2)
  const [from, to] = [route[index]!, route[index + 1]!]
  const rest = place - index

  return [mix(from[0], to[0], rest), mix(from[1], to[1], rest), mix(from[2], to[2], rest)]
}

export function lengthOf(route: readonly Point3[]) {
  return route.reduce(function (sum, [x, y, z], index) {
    const [px, py, pz] = route[index - 1] ?? [x, y, z]

    return sum + Math.hypot(x - px, y - py, z - pz)
  }, 0)
}

/**
 * Draws a capsule as a line with round ends, for the drawing under the light.
 */
export function placeCapsule(
  group: Element,
  projection: Projection,
  { from, to, radius }: Pick<Rod, 'from' | 'to' | 'radius'>,
  opacity: number
) {
  const d = pathOf([iso(from, projection), iso(to, projection)])
  const width = radius * 2 * projection.scale * Math.sqrt(1.6)

  if (group.childElementCount === 0) {
    group.innerHTML = '<path class="figure-shell"/><path class="figure-shell-inside"/>'
  }

  group.setAttribute('opacity', opacity.toFixed(3))
  group.children[0]!.setAttribute('d', d)
  group.children[0]!.setAttribute('stroke-width', String(width))
  group.children[1]!.setAttribute('d', d)
  group.children[1]!.setAttribute('stroke-width', String(width - 1.6))
}

/**
 * Starts a figure. Only what moves is in the second drawing of the stage,
 * so the browser never paints the first one again.
 */
export function openScene({ stage, solids, sizes, panelSize, draw }: SceneOptions): Scene {
  const canvas = stage.querySelector('canvas')!
  const { width, height } = stage.querySelector('svg')!.viewBox.baseVal
  const stillness = matchMedia('(prefers-reduced-motion: reduce)')
  const { boxes, rounds, projection } = solids
  const columns = solids.columns.length > 0 ? solids.columns : [[0, 0, 0, -1] as const]
  const glasses = 3
  const panels = 3

  const layer = createLayer({
    canvas,
    projection,
    view: [width, height],
    fragment: lightGlsl({
      ...sizes,
      boxes: boxes.length,
      columns: columns.length,
      rounds: rounds.length,
      glasses,
      panels,
    }),
    fixed: {
      uLow: boxes.flatMap(([low]) => low),
      uHigh: boxes.flatMap(([, high]) => high),
      uCorners: boxes.map(([, , corner = 2]) => corner),
      uColumns: columns.flat(),
      uAxisFrom: rounds.flatMap(({ from, radius }) => [...from, radius]),
      uAxisTo: rounds.flatMap(({ to, isCapsule }) => [...to, isCapsule ? 1 : 0]),
      uPanelSize: panelSize ?? [1, 1],
    },
  })

  /** Fills what is left of a list, as a shader cannot have a shorter one. */
  function list<T>(items: readonly T[], size: number, write: (item: T) => readonly number[]) {
    const numbers = items.slice(0, size).flatMap(write)
    const each = items.length > 0 ? numbers.length / Math.min(size, items.length) : 4

    return [...numbers, ...Array.from({ length: size * each - numbers.length }, () => 0)]
  }

  let isVisible = false
  let frame = 0
  let last = 0
  let clock = 0
  let slow = 0
  // As sharp as the lines, or the light would step along them.
  let density = Math.min(2, window.devicePixelRatio || 1)

  layer?.setDensity(density)

  function loop(now: number) {
    const gap = (now - last) / 1000
    const step = last === 0 ? 1 / 60 : Math.min(gap, longestFrame)
    const isCalm = stillness.matches

    last = now
    clock += step

    const { lamps, rods, glasses: bells = [], panels: windows = [] } = draw({ step, clock, isCalm })

    layer?.draw({
      uTime: isCalm ? 0.8 : clock,
      uLamps: list(lamps, sizes.lamps, ({ at }) => [...at, 9]),
      uColors: [
        ...lamps.flatMap(({ color, power }) => color.map((channel) => channel * power)),
        ...Array.from({ length: (sizes.lamps - lamps.length) * 3 }, () => 0),
      ],
      uFrom: list(rods, sizes.rods, ({ from, radius }) => [...from, radius]),
      uTo: list(rods, sizes.rods, ({ to, power }) => [...to, power]),
      uTint: list(rods, sizes.rods, ({ color, isSpark }) => [...color, isSpark ? 0 : 1]),
      uGlass: list(bells, glasses, ({ at, radius, top }) => [...at, radius, top]),
      uGlow: list(bells, glasses, ({ color, power, bottom }) => [
        ...color.map((channel) => channel * power),
        bottom,
      ]),
      uPanels: list(windows, panels, ([at, power]) => [...at, power]),
    })

    // A slow device gets fewer pixels before it gets fewer frames.
    slow = gap > 0.021 && gap < 0.2 ? slow + 1 : Math.max(0, slow - 0.5)

    if (slow > 20 && density > 0.5) {
      density *= 0.75
      slow = 0
      layer?.setDensity(density)
    }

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

  return {
    isVisible: () => isVisible,
    stop() {
      isVisible = false
      observer.disconnect()
      cancelAnimationFrame(frame)
    },
  }
}

/**
 * Plays by itself until someone takes over, and goes on when they have
 * left it alone for a while.
 */
export function openTour(scene: Scene, steps: readonly (readonly [() => void, number])[]) {
  /** How long it waits for a visitor. */
  const patience = 14_000
  let touchedAt = -patience
  let isStopped = false
  let timer: ReturnType<typeof setTimeout>

  function play(index: number) {
    if (isStopped) {
      return
    }

    if (!scene.isVisible() || performance.now() - touchedAt < patience) {
      timer = setTimeout(play, 300, index)

      return
    }

    const [action, time] = steps[index]!

    action()

    // Someone who wants stillness gets one answer, and the buttons.
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      timer = setTimeout(play, time, (index + 1) % steps.length)
    }
  }

  timer = setTimeout(play, 700, 0)

  return {
    /**
     * Runs what a visitor asked for.
     */
    touch(action: () => void) {
      touchedAt = performance.now()
      action()
    },
    stop() {
      isStopped = true
      clearTimeout(timer)
    },
  }
}
