'use client'

import { useSyncExternalStore } from 'react'
import { Kbd } from '@studiolambda/design'

/**
 * Props for the ShortcutKey component.
 */
export interface ShortcutKeyProps {
  /**
   * Class of its element, such as one that hides it on a phone.
   */
  readonly className?: string | undefined
}

/**
 * Never changes, so there is nothing to listen to.
 */
function subscribe() {
  return () => {}
}

/**
 * Renders the keys that open the search, as the keyboard of the visitor
 * names them. The server cannot know, so it sends those of a Mac.
 *
 * @param props - The class of its element.
 */
export function ShortcutKey({ className }: ShortcutKeyProps) {
  const isApple = useSyncExternalStore(
    subscribe,
    () => /mac|iphone|ipad/i.test(navigator.platform),
    () => true
  )

  return (
    <Kbd className={className} aria-hidden>
      {isApple ? '⌘K' : 'Ctrl K'}
    </Kbd>
  )
}
