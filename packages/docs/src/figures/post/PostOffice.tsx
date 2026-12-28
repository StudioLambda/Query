import { PostOfficeLive } from 'docs:figures/post/PostOfficeLive'
import { drawing, office, view } from 'docs:figures/post/geometry'

/**
 * Renders Query as a post office: readers that ask, an answer that is
 * kept warm under a glass, and one capsule that goes to the server.
 */
export function PostOffice() {
  return <PostOfficeLive plan={office} drawing={drawing} view={view} />
}
