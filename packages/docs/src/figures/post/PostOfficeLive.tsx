'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatedNumber, Button, Stack, Text } from '@studiolambda/design'
import { type Post } from 'docs:figures/post/geometry'
import { openOffice, type Office, type OfficeReport } from 'docs:figures/post/office'

/**
 * Props for the PostOfficeLive component.
 */
export interface PostOfficeLiveProps {
  /**
   * The numbers behind the drawing.
   */
  readonly post: Post

  /**
   * The drawing, which the server has already made.
   */
  readonly children: ReactNode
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
export function PostOfficeLive({ post, children }: PostOfficeLiveProps) {
  const stage = useRef<HTMLDivElement>(null)
  const office = useRef<Office>(null)
  const [{ reads, requests, message }, setReport] = useState(start)

  useEffect(
    function () {
      const opened = openOffice(stage.current!, post, setReport)

      office.current = opened

      return () => opened.stop()
    },
    [post]
  )

  function askFrom(target: EventTarget) {
    const reader = target instanceof Element ? target.closest('[data-reader]') : null

    if (reader !== null) {
      office.current?.ask(Number(reader.getAttribute('data-reader')))
    }

    return reader !== null
  }

  return (
    <div className="figure">
      <div ref={stage} className="figure-stage">
        <svg
          className="iso"
          viewBox="0 0 1216 740"
          role="group"
          aria-label="Three readers on a bench, wired to a glass bell that keeps one answer warm. A tube goes from the bell to a server, and one capsule travels in it."
          onClick={({ target }) => void askFrom(target)}
          onKeyDown={function (event) {
            if ((event.key === 'Enter' || event.key === ' ') && askFrom(event.target)) {
              event.preventDefault()
            }
          }}>
          {children}
        </svg>
        <canvas aria-hidden="true" />
      </div>
      <div className="figure-panel">
        <Text as="div" className="figure-message">
          {message}
        </Text>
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
      </div>
    </div>
  )
}
