/**
 * How a bar looks: a value on screen, a wait, an answer that cools down,
 * one that is cold, work of the server, or work that did not count.
 */
export type Kind = 'value' | 'wait' | 'warm' | 'cold' | 'work' | 'lost'

/**
 * A stretch of time in a lane.
 */
export interface Bar {
  readonly id: number
  readonly lane: string
  readonly kind: Kind
  readonly label: string
  readonly start: number

  /**
   * When it ended, or nothing while it goes on.
   */
  readonly end?: number

  /**
   * How long it can last. Its color runs over that time.
   */
  readonly span?: number
}

/**
 * Something that happens at once.
 */
export interface Mark {
  readonly id: number
  readonly lane: string
  readonly label: string
  readonly at: number
}

/**
 * Everything that a scenario has written so far.
 */
export interface Recording {
  readonly bars: readonly Bar[]
  readonly marks: readonly Mark[]
}

/**
 * Writes what happens, at the moment it happens.
 */
export interface Tape {
  /**
   * Starts a bar, and returns how to end it. It can end as another kind.
   */
  readonly begin: (
    lane: string,
    kind: Kind,
    label: string,
    span?: number
  ) => (ending?: { readonly kind?: Kind; readonly label?: string }) => void

  /**
   * Writes something that happens at once.
   */
  readonly mark: (lane: string, label: string) => void

  /**
   * Does something later, unless the scenario has been stopped.
   */
  readonly after: (time: number, action: () => void) => void
}

/**
 * Something to record.
 */
export interface Scenario {
  readonly value: string
  readonly label: string

  /**
   * What to see in it.
   */
  readonly description: string

  /**
   * How long it takes, in milliseconds.
   */
  readonly duration: number

  readonly run: (tape: Tape) => void
}

export const empty: Recording = { bars: [], marks: [] }

/**
 * Runs a scenario and tells what it has written after each change.
 *
 * @returns Stops it.
 */
export function record(scenario: Scenario, onChange: (recording: Recording) => void) {
  const start = performance.now()
  const timers = new Set<ReturnType<typeof setTimeout>>()
  let recording = empty
  let count = 0
  let isStopped = false

  const now = () => Math.min(scenario.duration, performance.now() - start)

  function write(next: Partial<Recording>) {
    if (!isStopped) {
      recording = { ...recording, ...next }
      onChange(recording)
    }
  }

  scenario.run({
    begin(lane, kind, label, span) {
      const id = (count += 1)

      write({ bars: [...recording.bars, { id, lane, kind, label, span, start: now() }] })

      return function (ending) {
        write({
          bars: recording.bars.map((bar) =>
            bar.id === id && bar.end === undefined ? { ...bar, ...ending, end: now() } : bar
          ),
        })
      }
    },
    mark(lane, label) {
      write({ marks: [...recording.marks, { id: (count += 1), lane, label, at: now() }] })
    },
    after(time, action) {
      timers.add(setTimeout(action, time))
    },
  })

  return function () {
    isStopped = true
    timers.forEach(clearTimeout)
  }
}
