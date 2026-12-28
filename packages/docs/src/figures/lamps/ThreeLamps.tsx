import { ThreeLampsLive } from 'docs:figures/lamps/ThreeLampsLive'
import { drawing, lamps, view } from 'docs:figures/lamps/geometry'

/**
 * Renders the same read under three policies, as three lamps that cool
 * down while their answer gets old.
 */
export function ThreeLamps() {
  return <ThreeLampsLive plan={lamps} drawing={drawing} view={view} />
}
