import { cloneElement, useEffect, useId, useRef, useState } from 'react'
import type { HTMLAttributes, ReactElement, ReactNode } from 'react'

type TooltipTrigger = HTMLAttributes<HTMLElement> & {
  children?: ReactNode
  'data-tooltip-trigger'?: ''
}

interface TooltipProps {
  label: string
  enabled?: boolean
  suppressHover?: boolean
  children: ReactElement<TooltipTrigger>
}

const hoverDelay = 600

/** Describes an existing named control without wrapping its DOM element. */
export function Tooltip({
  label,
  enabled = true,
  suppressHover = false,
  children,
}: TooltipProps) {
  const id = useId()
  const timer = useRef<number>()
  const hovered = useRef(false)
  const focused = useRef(false)
  const suppressUntilExit = useRef(false)
  const [visibility, setVisibility] = useState<
    'closed' | 'hover' | 'focus' | 'dismissed'
  >('closed')
  const open = visibility === 'focus' || (visibility === 'hover' && !suppressHover)
  const instantClose = visibility === 'dismissed' || (suppressHover && !open)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  useEffect(() => {
    if (enabled) return
    window.clearTimeout(timer.current)
    hovered.current = false
    focused.current = false
    suppressUntilExit.current = false
    setVisibility('closed')
  }, [enabled])

  useEffect(() => {
    if (!suppressHover) return
    window.clearTimeout(timer.current)
    hovered.current = false
    setVisibility((current) => (current === 'hover' ? 'dismissed' : current))
  }, [suppressHover])

  useEffect(() => {
    if (!enabled || !open) return

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      window.clearTimeout(timer.current)
      setVisibility('closed')
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [enabled, open])

  if (!enabled) return children

  const trigger = children.props
  const dismiss = () => {
    window.clearTimeout(timer.current)
    hovered.current = false
    focused.current = false
    suppressUntilExit.current = true
    setVisibility('dismissed')
  }
  const closeOnExit = () => {
    setVisibility((current) => (current === 'dismissed' ? current : 'closed'))
  }

  return cloneElement(
    children,
    {
      'aria-describedby': open
        ? [trigger['aria-describedby'], id].filter(Boolean).join(' ')
        : trigger['aria-describedby'],
      'data-tooltip-trigger': '',
      onPointerDown: (event) => {
        if (event.button === 0) dismiss()
        trigger.onPointerDown?.(event)
      },
      onPointerEnter: (event) => {
        trigger.onPointerEnter?.(event)
        if (event.pointerType === 'touch' || suppressHover || suppressUntilExit.current)
          return

        hovered.current = true
        if (open) return
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setVisibility('hover'), hoverDelay)
      },
      onPointerLeave: (event) => {
        trigger.onPointerLeave?.(event)
        if (event.pointerType === 'touch') return

        suppressUntilExit.current = false
        hovered.current = false
        window.clearTimeout(timer.current)
        if (!focused.current) closeOnExit()
      },
      onFocus: (event) => {
        trigger.onFocus?.(event)
        if (suppressUntilExit.current || !event.currentTarget.matches(':focus-visible'))
          return

        focused.current = true
        window.clearTimeout(timer.current)
        setVisibility('focus')
      },
      onBlur: (event) => {
        trigger.onBlur?.(event)
        suppressUntilExit.current = false
        focused.current = false
        if (hovered.current && !suppressHover) {
          setVisibility((current) => (current === 'focus' ? 'hover' : current))
        } else {
          closeOnExit()
        }
      },
      onClick: (event) => {
        dismiss()
        trigger.onClick?.(event)
      },
    },
    trigger.children,
    <span
      id={id}
      role="tooltip"
      className={instantClose ? 'ui-tooltip !transition-none' : 'ui-tooltip'}
      data-open={open}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
      }}
    >
      <span className="ui-tooltip-label rounded-lg border border-subtle-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink shadow-card">
        {label}
      </span>
    </span>
  )
}
