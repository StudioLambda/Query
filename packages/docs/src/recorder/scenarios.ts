import { createQuery, type Options } from '@studiolambda/query'
import { type Scenario, type Tape } from 'docs:recorder/tape'

export const lanes = ['On screen', 'Cache', 'Server']

const key = '/api/stations/7'
const lifetime = 2000

/**
 * Builds a cache whose every step goes to the tape, over a server that
 * gives the answers of the list, each after its own time.
 */
function openCache(tape: Tape, answers: readonly (readonly [value: number, time: number])[]) {
  let requests = 0
  let endScreen: ReturnType<Tape['begin']> | undefined
  let endCache: ReturnType<Tape['begin']> | undefined

  const query = createQuery({
    expiration: () => lifetime,
    fetcher: (_key, { signal }) =>
      new Promise<number>(function (resolve, reject) {
        const [value, time] = answers[Math.min(requests, answers.length - 1)]!
        const end = tape.begin('Server', 'work', `Request ${(requests += 1)}`)

        tape.after(time, function () {
          if (signal.aborted) {
            return
          }

          resolve(value)
          // The cache has decided by now whether the answer counts.
          setTimeout(async function () {
            const isKept = (await query.snapshot<number>(key)) === value

            end(isKept ? { label: `${value}` } : { kind: 'lost', label: `${value}, too late` })
          })
        })
        signal.addEventListener('abort', function () {
          end({ kind: 'lost', label: 'Aborted' })
          reject(signal.reason)
        })
      }),
  })

  function show(value: number) {
    endScreen?.()
    endScreen = tape.begin('On screen', 'value', `${value}`)
  }

  function keep(value: number) {
    endCache?.()

    const end = (endCache = tape.begin('Cache', 'warm', `${value}`, lifetime))

    tape.after(lifetime, function () {
      if (endCache === end) {
        end()
        endCache = tape.begin('Cache', 'cold', `${value}, past its lifetime`)
      }
    })
    show(value)
  }

  query.subscribe<number>(key, 'resolved', ({ detail }) => keep(Number(detail)))
  query.subscribe<number>(key, 'mutated', ({ detail }) => keep(Number(detail)))

  return {
    query,

    /**
     * Opens a component that reads the key.
     */
    read(options?: Options<number>) {
      let isWaiting = true

      tape.mark('On screen', 'Read')

      const answer = query.query<number>(key, options)

      // An answer that was there needs no time at all.
      setTimeout(function () {
        if (isWaiting) {
          endScreen?.()
          endScreen = tape.begin('On screen', 'wait', 'Waiting')
        }
      })

      answer.then(
        function (value) {
          isWaiting = false
          show(value)
        },
        () => undefined
      )
    },
  }
}

const answers = [
  [8, 900],
  [11, 900],
  [9, 900],
] as const

/**
 * The same three reads, under each policy.
 */
export const freshness: readonly Scenario[] = [
  {
    value: 'default',
    label: 'By default',
    duration: 7000,
    description:
      'The second read finds a fresh answer, and nothing goes to the server. The third finds an old one: it shows at once, and the new one replaces it. The screen waits only the first time.',
    run(tape) {
      const { read } = openCache(tape, answers)

      read()
      tape.after(2000, () => read())
      tape.after(4400, () => read())
    },
  },
  {
    value: 'stale',
    label: 'stale: false',
    duration: 7000,
    description:
      'The same three reads, but an answer past its lifetime is never shown. The third read waits for the server, as the first did.',
    run(tape) {
      const { read } = openCache(tape, answers)

      read({ stale: false })
      tape.after(2000, () => read({ stale: false }))
      tape.after(4400, () => read({ stale: false }))
    },
  },
  {
    value: 'fresh',
    label: 'fresh: true',
    duration: 7000,
    description:
      'Now each read skips the cache. The third comes while the second is still waiting, so that request is aborted and a new one takes its place.',
    run(tape) {
      const { read } = openCache(tape, answers)

      read({ fresh: true })
      tape.after(2600, () => read({ fresh: true }))
      tape.after(3100, () => read({ fresh: true }))
    },
  },
]

/**
 * What can go wrong when an app reads and writes at once, and does not.
 */
export const ordering: readonly Scenario[] = [
  {
    value: 'late',
    label: 'A slow answer',
    duration: 6000,
    description:
      'Someone takes a bike while a request is under way. Its answer was made before that, so when it arrives with 8 the cache does not take it. The screen never goes back.',
    run(tape) {
      const { query, read } = openCache(tape, [
        [8, 700],
        [8, 1700],
      ])

      read()
      tape.after(2900, () => read())
      tape.after(3500, function () {
        tape.mark('On screen', 'Take one')
        void query.mutate<number>(key, (bikes = 0) => bikes - 1, { expiration: () => lifetime })
      })
    },
  },
  {
    value: 'two',
    label: 'Two writes at once',
    duration: 6000,
    description:
      'Two people take a bike, and the first write takes longer. The second one waits for it and starts from its result, so 8 becomes 7 and then 6. No write is lost.',
    run(tape) {
      const { query, read } = openCache(tape, [[8, 700]])

      const takeOne = (time: number) =>
        query.mutate<number>(
          key,
          async function (bikes = 0) {
            const end = tape.begin('Server', 'work', `Write from ${bikes}`)

            await new Promise((resolve) => setTimeout(resolve, time))
            end({ label: `${bikes} − 1` })

            return bikes - 1
          },
          { expiration: () => lifetime }
        )

      read()
      tape.after(1500, function () {
        tape.mark('On screen', 'Take one')
        void takeOne(1500)
      })
      tape.after(2100, function () {
        tape.mark('On screen', 'Take one')
        void takeOne(700)
      })
    },
  },
]
