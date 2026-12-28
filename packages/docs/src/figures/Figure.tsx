import { type ComponentProps, type ReactNode, type Ref } from 'react'

/**
 * Props for the Figure component.
 */
export interface FigureProps extends Omit<ComponentProps<'svg'>, 'ref' | 'children'> {
  /**
   * The element that holds the drawing and its light.
   */
  readonly stage: Ref<HTMLDivElement>

  /**
   * What the drawing shows, in words.
   */
  readonly label: string

  /**
   * What never moves.
   */
  readonly still: string

  /**
   * What moves, which goes over it.
   */
  readonly moving: string

  readonly width: number
  readonly height: number

  /**
   * The message and the controls.
   */
  readonly children: ReactNode
}

/**
 * Renders a drawing, its light and what controls it.
 *
 * @param props - The drawing, and any prop of the part that moves.
 */
export function Figure({
  stage,
  label,
  still,
  moving,
  width,
  height,
  children,
  ...props
}: FigureProps) {
  const viewBox = `0 0 ${width} ${height}`

  return (
    <div className="figure">
      <div ref={stage} className="figure-stage" style={{ aspectRatio: `${width} / ${height}` }}>
        {/* The kit writes both drawings from numbers, so they are safe. */}
        <svg
          className="iso"
          viewBox={viewBox}
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: still }}
        />
        <svg
          className="iso"
          viewBox={viewBox}
          role="group"
          aria-label={label}
          dangerouslySetInnerHTML={{ __html: moving }}
          {...props}
        />
        <canvas aria-hidden="true" />
      </div>
      <div className="figure-panel">{children}</div>
    </div>
  )
}

/**
 * Renders what the figure just did. Each message fades in.
 */
export function FigureMessage({ children }: { readonly children: string }) {
  return (
    <p className="figure-message">
      <span key={children}>{children}</span>
    </p>
  )
}
