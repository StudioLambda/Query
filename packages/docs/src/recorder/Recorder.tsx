'use client'

import { RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Box, Button, SegmentedControl, Stack, Text } from '@studiolambda/design'
import { empty, record, type Bar, type Scenario } from 'docs:recorder/tape'

/**
 * Props for the Recorder component.
 */
export interface RecorderProps {
  /**
   * What the choice is about, for screen readers.
   */
  readonly label: string

  /**
   * The rows of the chart, from top to bottom.
   */
  readonly lanes: readonly string[]

  /**
   * What can be recorded.
   */
  readonly scenarios: readonly Scenario[]
}

/**
 * Records the library while it runs, one lane for each part of an app.
 * Nothing here is drawn ahead of time: each bar is written when it happens.
 *
 * @param props - The lanes and the scenarios.
 */
export function Recorder({ label, lanes, scenarios }: RecorderProps) {
  const element = useRef<HTMLDivElement>(null)
  const [isSeen, setIsSeen] = useState(false)
  const [run, setRun] = useState({ value: scenarios[0]?.value, count: 0 })
  const [recording, setRecording] = useState(empty)
  const [now, setNow] = useState(0)
  const { duration, description } = scenarios.find(({ value }) => value === run.value)!

  useEffect(function () {
    const observer = new IntersectionObserver(
      (entries) => entries.some(({ isIntersecting }) => isIntersecting) && setIsSeen(true),
      { threshold: 0.6 }
    )

    observer.observe(element.current!)

    return () => observer.disconnect()
  }, [])

  useEffect(
    function () {
      if (!isSeen) {
        return
      }

      const scenario = scenarios.find(({ value }) => value === run.value)!
      const start = performance.now()
      const stop = record(scenario, setRecording)
      let frame = requestAnimationFrame(function tick() {
        const age = performance.now() - start

        setNow(Math.min(scenario.duration, age))
        frame = age < scenario.duration ? requestAnimationFrame(tick) : 0
      })

      return function () {
        stop()
        cancelAnimationFrame(frame)
      }
    },
    [isSeen, scenarios, run]
  )

  function play(value = run.value) {
    setRecording(empty)
    setNow(0)
    setIsSeen(true)
    setRun(({ count }) => ({ value, count: count + 1 }))
  }

  const percent = (time: number) => `${(time / duration) * 100}%`

  function place({ start, end = now, span }: Bar) {
    const length = Math.max(0, end - start)

    return span === undefined
      ? { left: percent(start), width: percent(length) }
      : {
          left: percent(start),
          width: percent(Math.min(span, duration - start)),
          backgroundSize: `${(span / Math.min(span, duration - start)) * 100}% 100%`,
          clipPath: `inset(0 ${100 - (length / Math.min(span, duration - start)) * 100}% 0 0 round 6px)`,
        }
  }

  return (
    <Box surface="card" ref={element}>
      <Stack gap="large">
        <Stack direction="row" gap="medium" justify="between" align="center" wrap>
          <SegmentedControl
            aria-label={label}
            options={scenarios}
            value={run.value}
            onChange={play}
          />
          <Button
            variant="bare"
            icon={<RotateCcw size={18} />}
            label="Play again"
            onClick={() => play()}
          />
        </Stack>
        <div className="recorder" role="img" aria-label={description}>
          {lanes.map((lane) => (
            <div key={lane} className="recorder-row">
              <span className="recorder-name">{lane}</span>
              <div className="recorder-lane">
                {recording.bars
                  .filter((bar) => bar.lane === lane)
                  .map((bar) => (
                    <span
                      key={bar.id}
                      className="recorder-bar"
                      data-kind={bar.kind}
                      style={place(bar)}>
                      <span>{bar.label}</span>
                    </span>
                  ))}
                {recording.marks
                  .filter((mark) => mark.lane === lane)
                  .map(({ id, label, at }) => (
                    <span key={id} className="recorder-mark" style={{ left: percent(at) }}>
                      <span>{label}</span>
                    </span>
                  ))}
              </div>
            </div>
          ))}
          <div className="recorder-row recorder-scale">
            <span className="recorder-name" />
            <div className="recorder-lane">
              {Array.from({ length: Math.floor(duration / 1000) + 1 }, (_, second) => (
                <span key={second} style={{ left: percent(second * 1000) }}>
                  {second} s
                </span>
              ))}
              {now > 0 && now < duration && (
                <span className="recorder-head" style={{ left: percent(now) }} />
              )}
            </div>
          </div>
        </div>
        <Text className="recorder-text">{description}</Text>
      </Stack>
    </Box>
  )
}
