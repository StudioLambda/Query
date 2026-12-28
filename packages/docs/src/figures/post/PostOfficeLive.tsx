'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatedNumber, Button, Stack, Text } from '@studiolambda/design'
import { Figure, FigureMessage } from 'docs:figures/Figure'
import { type Part } from 'docs:figures/parts'
import { type OfficePlan } from 'docs:figures/post/geometry'
import { openOffice, type Office, type OfficeReport } from 'docs:figures/post/office'

/**
 * Props for the PostOfficeLive component.
 */
export interface PostOfficeLiveProps {
  /**
   * The numbers behind the drawing.
   */
  readonly plan: OfficePlan

  /**
   * The drawing, which the server has already made.
   */
  readonly drawing: Part
  readonly view: { readonly width: number; readonly height: number }
}

const start: OfficeReport = {
  reads: 0,
  requests: 0,
  message: 'Three readers want the same number.',
}

/**
 * Moves and lights the drawing of the post office, and says what the
 * cache just did.
 *
 * @param props - The drawing and its numbers.
 */
export function PostOfficeLive({ plan, drawing, view }: PostOfficeLiveProps) {
  const stage = useRef<HTMLDivElement>(null)
  const office = useRef<Office>(null)
  const [{ reads, requests, message }, setReport] = useState(start)

  useEffect(
    function () {
      const opened = openOffice(stage.current!, plan, setReport)

      office.current = opened

      return () => opened.stop()
    },
    [plan]
  )

  function askFrom(target: EventTarget) {
    const reader = target instanceof Element ? target.closest('[data-reader]') : null

    if (reader !== null) {
      office.current?.ask(Number(reader.getAttribute('data-reader')))
    }

    return reader !== null
  }

  return (
    <Figure
      stage={stage}
      {...drawing}
      width={view.width}
      height={view.height}
      label="Three readers on a bench, wired to a glass bell that keeps one answer warm. A tube goes from the bell to a server, and one capsule travels in it."
      onClick={({ target }) => void askFrom(target)}
      onKeyDown={function (event) {
        if ((event.key === 'Enter' || event.key === ' ') && askFrom(event.target)) {
          event.preventDefault()
        }
      }}>
      <FigureMessage>{message}</FigureMessage>
      <Stack direction="row" gap="small" wrap>
        <Button variant="solid" onClick={() => office.current?.askAll()}>
          Ask from all three
        </Button>
        <Button onClick={() => office.current?.take()}>Take a bike</Button>
      </Stack>
      <Text as="div" size="small" tone="soft">
        <AnimatedNumber value={reads} /> reads, <AnimatedNumber value={requests} />{' '}
        {requests === 1 ? 'request' : 'requests'}
      </Text>
    </Figure>
  )
}
