import { PostOfficeLive } from 'docs:figures/post/PostOfficeLive'
import { drawing, post } from 'docs:figures/post/geometry'

/**
 * Renders Query as a post office: readers that ask, an answer that is
 * kept warm under a glass, and one capsule that goes to the server.
 */
export function PostOffice() {
  return (
    <PostOfficeLive post={post}>
      {/* The kit writes this SVG from numbers, so it is safe. */}
      <g dangerouslySetInnerHTML={{ __html: drawing }} />
    </PostOfficeLive>
  )
}
