import { EventTickerLive } from 'docs:figures/ticker/EventTickerLive'
import { drawing, ticker, view } from 'docs:figures/ticker/geometry'

/**
 * Renders the events of a key as a machine that prints them on a tape.
 */
export function EventTicker() {
  return <EventTickerLive plan={ticker} drawing={drawing} view={view} />
}
