'use client'

import { Recorder } from 'docs:recorder/Recorder'
import { freshness, lanes, ordering } from 'docs:recorder/scenarios'

/**
 * Records what each policy does with an answer that gets old.
 */
export function FreshnessRecorder() {
  return <Recorder label="Policy" lanes={lanes} scenarios={freshness} />
}

/**
 * Records what happens to writes that meet a request, or each other.
 */
export function OrderRecorder() {
  return <Recorder label="What happens" lanes={lanes} scenarios={ordering} />
}
