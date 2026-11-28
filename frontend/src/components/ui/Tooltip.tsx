import { cloneElement, useEffect, useId, useRef, useState } from 'react'
import type { HTMLAttributes, ReactElement, ReactNode } from 'react'

type TooltipTrigger = HTMLAttributes<HTMLElement> & {
  children?: ReactNode
  'data-tooltip-trigger'?: ''
}

interface TooltipProps {
  label: string
  enabled?: boolean
  children: ReactElement<TooltipTrigger>
}

const hoverDelay = 600

/** Describes an existing named control without wrapping its DOM element. */
export function Tooltip({ label, enabled = true, children }: TooltipProps) {
  const id = useId()
  const timer = useRef<number>()
  const hovered = useRef(false)
  const focused = useRef(false)
  const [open, setOpen] = useState(false)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  useEffect(() => {
    if (enabled) return
    window.clearTimeout(timer.current)
    hovered.current = false
    focused.current = false
    setOpen(false)
  }, [enabled])

  useEffect(() => {
    if (!enabled || !open) return

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      window.clearTimeout(timer.current)
      setOpen(false)
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [enabled, open])

  if (!enabled) return children

  const trigger = children.props
  return cloneElement(
    children,
    {
      'aria-describedby': open
        ? [trigger['aria-describedby'], id].filter(Boolean).join(' ')
        : trigger['aria-describedby'],
      'data-tooltip-trigger': '',
      onPointerEnter: (event) => {
        trigger.onPointerEnter?.(event)
        if (event.pointerType === 'touch') return

        hovered.current = true
        if (open) return
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setOpen(true), hoverDelay)
      },
      onPointerLeave: (event) => {
        trigger.onPointerLeave?.(event)
        if (event.pointerType === 'touch') return

        hovered.current = false
        window.clearTimeout(timer.current)
        if (!focused.current) setOpen(false)
      },
      onFocus: (event) => {
        trigger.onFocus?.(event)
        if (!event.currentTarget.matches(':focus-visible')) return

        focused.current = true
        window.clearTimeout(timer.current)
        setOpen(true)
      },
      onBlur: (event) => {
        trigger.onBlur?.(event)
        focused.current = false
        if (!hovered.current) setOpen(false)
      },
      onClick: (event) => {
        window.clearTimeout(timer.current)
        setOpen(false)
        trigger.onClick?.(event)
      },
    },
    trigger.children,
    <span
      id={id}
      role="tooltip"
      className="ui-tooltip"
      data-open={open}
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
      }}
    >
      <span className="ui-tooltip-label rounded-lg bg-ink px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm">
        {label}
      </span>
    </span>
  )
}
