import { Button, Section, Stack } from '@studiolambda/design'

/**
 * Renders what a wrong address shows.
 */
export function NotFoundPage() {
  return (
    <Section
      level={1}
      titleSize="display"
      title="Nothing lives here"
      description="The address may be mistyped, or the page has moved."
      actions={
        <Stack direction="row" gap="small">
          <Button variant="solid" href="/guides/getting-started/">
            Read the guides
          </Button>
          <Button href="/">Go to the start</Button>
        </Stack>
      }
    />
  )
}
