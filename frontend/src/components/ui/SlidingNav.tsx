import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { cn } from '../../lib/utils'

interface SlidingNavProps {
  label: string
  /** Key that changes whenever the active item may change. */
  locationKey: string
  variant?: 'links' | 'tabs'
  className?: string
  indicatorClassName?: string
  children: ReactNode
}

/** Position a shared background under the active direct child. */
export function SlidingNav({
  label,
  locationKey,
  variant = 'links',
  className,
  indicatorClassName,
  children,
}: SlidingNavProps) {
  const navRef = useRef<HTMLElement | null>(null)
  const indicatorRef = useRef<HTMLSpanElement>(null)
  const isTabList = variant === 'tabs'
  const Container = isTabList ? 'div' : 'nav'

  useLayoutEffect(() => {
    const nav = navRef.current
    const indicator = indicatorRef.current
    if (!nav || !indicator) return

    const itemsSelector = isTabList ? ':scope > button[role="tab"]' : ':scope > a'
    const activeSelector = isTabList
      ? `${itemsSelector}[aria-selected="true"]`
      : ':scope > a[aria-current="page"], :scope > a[aria-current="location"]'

    const measure = () => {
      const current = nav.querySelector<HTMLElement>(activeSelector)
      if (!current || current.offsetWidth === 0) {
        indicator.hidden = true
        return
      }

      indicator.style.width = `${current.offsetWidth}px`
      indicator.style.height = `${current.offsetHeight}px`
      indicator.style.transform = `translate(${current.offsetLeft}px, ${current.offsetTop}px)`
      indicator.hidden = false
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(nav)
    nav.querySelectorAll(itemsSelector).forEach((item) => observer.observe(item))
    return () => observer.disconnect()
  }, [locationKey, isTabList, children])

  return (
    <Container
      ref={(node: HTMLElement | null) => {
        navRef.current = node
      }}
      role={isTabList ? 'tablist' : undefined}
      aria-label={label}
      className={cn('sliding-nav', className)}
    >
      <span
        ref={indicatorRef}
        aria-hidden="true"
        hidden
        className={cn('sliding-nav-indicator rounded-xl', indicatorClassName)}
      />
      {children}
    </Container>
  )
}
