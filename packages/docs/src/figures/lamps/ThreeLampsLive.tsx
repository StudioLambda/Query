'use client'

import { useEffect, useRef, useState } from 'react'
import { Button, Field, Slider } from '@studiolambda/design'
import { Figure, FigureMessage } from 'docs:figures/Figure'
import { type LampsPlan } from 'docs:figures/lamps/geometry'
import { openLamps, type Lamps } from 'docs:figures/lamps/lamps'
import { type Part } from 'docs:figures/parts'

/**
 * Props for the ThreeLampsLive component.
 */
export interface ThreeLampsLiveProps {
  /**
   * The numbers behind the drawing.
   */
  readonly plan: LampsPlan

  /**
   * The drawing, which the server has already made.
   */
  readonly drawing: Part
  readonly view: { readonly width: number; readonly height: number }
}

/**
 * Moves and lights the drawing of the three lamps. The visitor chooses
 * how old their answer is.
 *
 * @param props - The drawing and its numbers.
 */
export function ThreeLampsLive({ plan, drawing, view }: ThreeLampsLiveProps) {
  const stage = useRef<HTMLDivElement>(null)
  const lamps = useRef<Lamps>(null)
  const [{ age, message }, setReport] = useState({
    age: 0.8,
    message: 'Three readers, three policies, and an answer of the same age.',
  })

  useEffect(
    function () {
      const opened = openLamps(stage.current!, plan, setReport)

      lamps.current = opened

      return () => opened.stop()
    },
    [plan]
  )

  function readAgain(target: EventTarget) {
    const isReader = target instanceof Element && target.closest('[data-reader]') !== null

    if (isReader) {
      lamps.current?.read()
    }

    return isReader
  }

  return (
    <Figure
      stage={stage}
      {...drawing}
      width={view.width}
      height={view.height}
      label="Three glass bells in a row, each with a reader in front of it and a tube to the server behind it. Each bell keeps an answer that cools down with age."
      onClick={({ target }) => void readAgain(target)}
      onKeyDown={function (event) {
        if ((event.key === 'Enter' || event.key === ' ') && readAgain(event.target)) {
          event.preventDefault()
        }
      }}>
      <FigureMessage>{message}</FigureMessage>
      <Field label="Age of the answer" className="figure-slider">
        <Slider
          min={0}
          max={4}
          step={0.1}
          value={age}
          format={{ style: 'unit', unit: 'second', minimumFractionDigits: 1 }}
          onChange={(age) => lamps.current?.setAge(age)}
        />
      </Field>
      <Button onClick={() => lamps.current?.read()}>Read again</Button>
    </Figure>
  )
}
