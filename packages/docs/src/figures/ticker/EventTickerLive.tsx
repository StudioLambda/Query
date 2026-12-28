'use client'

import { useEffect, useRef, useState } from 'react'
import { Button, Stack } from '@studiolambda/design'
import { Figure, FigureMessage } from 'docs:figures/Figure'
import { type Part } from 'docs:figures/parts'
import { type TickerPlan } from 'docs:figures/ticker/geometry'
import { openTicker, type Ticker } from 'docs:figures/ticker/ticker'

/**
 * Props for the EventTickerLive component.
 */
export interface EventTickerLiveProps {
  /**
   * The numbers behind the drawing.
   */
  readonly plan: TickerPlan

  /**
   * The drawing, which the server has already made.
   */
  readonly drawing: Part
  readonly view: { readonly width: number; readonly height: number }
}

/**
 * Moves and lights the drawing of the ticker.
 *
 * @param props - The drawing and its numbers.
 */
export function EventTickerLive({ plan, drawing, view }: EventTickerLiveProps) {
  const stage = useRef<HTMLDivElement>(null)
  const ticker = useRef<Ticker>(null)
  const [message, setMessage] = useState('Every event of the key, as it happens.')

  useEffect(
    function () {
      const opened = openTicker(stage.current!, plan, setMessage)

      ticker.current = opened

      return () => opened.stop()
    },
    [plan]
  )

  return (
    <Figure
      stage={stage}
      {...drawing}
      width={view.width}
      height={view.height}
      label="A machine with a lamp on top that prints each event of a key on a paper tape.">
      <FigureMessage>{message}</FigureMessage>
      <Stack direction="row" gap="small" wrap>
        <Button variant="solid" onClick={() => ticker.current?.ask()}>
          Ask
        </Button>
        <Button onClick={() => ticker.current?.write()}>Write</Button>
      </Stack>
    </Figure>
  )
}
