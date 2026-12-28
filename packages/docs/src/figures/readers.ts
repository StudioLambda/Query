import { type Point3, type Projection } from 'docs:figures/kit/iso-kit'
import {
  ease,
  follow,
  follower,
  pointOn,
  type Color,
  type Frame,
  type Rod,
} from 'docs:figures/scene'

/**
 * Something on its way along a cable.
 */
export interface Pulse {
  readonly start: number
  readonly onArrive: () => void
}

/**
 * Draws a spark with its tail on a cable, which fades at both ends.
 */
export function sparkOn(
  cable: readonly Point3[],
  share: number,
  isForward: boolean,
  color: Color
): Rod {
  const head = ease(share)
  // The faster it goes, the longer it looks.
  const tail = ease(share - 0.09)
  const place = (at: number) => pointOn(cable, 0.03 + 0.94 * (isForward ? at : 1 - at))
  const lift = ([x, y, z]: Point3): Point3 => [x, y, z + 2]

  return {
    from: lift(place(tail)),
    to: lift(place(head)),
    radius: 3,
    color,
    isSpark: true,
    power: ease(share * 5) * ease((1 - share) * 5),
  }
}

/**
 * The windows and the buttons of the readers in a drawing.
 */
export function openFaces(stage: HTMLElement) {
  const buttons = [...stage.querySelectorAll<SVGGElement>('[data-button]')]
  const faces = [...stage.querySelectorAll<SVGGElement>('[data-face]')]
  const presses = buttons.map(() => ({ ...follower(), until: 0 }))
  const glows = faces.map(() => ({ ...follower(), until: 0 }))
  const shown = faces.map(() => '–')

  return {
    press(reader: number) {
      presses[reader]!.until = performance.now() + 150
    },

    /**
     * Turns the number of a reader, like a flap.
     */
    show(reader: number, next: string) {
      const [first, second] = faces[reader]!.querySelectorAll('text')

      glows[reader]!.until = performance.now() + 220

      if (shown[reader] === next || !first || !second) {
        return
      }

      shown[reader] = next
      second.textContent = next
      second.setAttribute('y', '0')
      first.setAttribute('y', '40')
      faces[reader]!.append(first)

      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const timing = { duration: 700, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }

        second.animate([{ transform: 'translateY(-34px)' }, { transform: 'none' }], timing)
        first.animate(
          [{ transform: 'translateY(-40px)' }, { transform: 'translateY(-6px)' }],
          timing
        )
      }
    },

    /**
     * Moves the buttons, and returns how much each window glows.
     */
    draw(
      frame: Frame,
      projection: Projection,
      translate: (projection: Projection, by: Point3) => string
    ) {
      const now = performance.now()

      buttons.forEach(function (button, index) {
        const press = presses[index]!

        follow(press, !frame.isCalm && now < press.until ? 1 : 0, frame, 0.14)
        button.setAttribute('transform', translate(projection, [0, 0, -3.6 * press.at]))
      })

      return glows.map(function (glow) {
        const isOn = !frame.isCalm && now < glow.until

        return follow(glow, isOn ? 1 : 0, frame, isOn ? 0.24 : 0.9)
      })
    },
  }
}
