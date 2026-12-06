import { useLayoutEffect, useRef } from 'react'

const durationMs = 800
const formatInteger = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }).format

interface CountUpProps {
  value: number
  formatValue?: (value: number) => string
}

// React Bits CountUp's default curve: cubic-bezier(0.33, 1, 0.68, 1).
function easeOut(progress: number) {
  if (progress <= 0) return 0
  if (progress >= 1) return 1

  let low = 0
  let high = 1

  for (let step = 0; step < 12; step++) {
    const t = (low + high) / 2
    const remaining = 1 - t
    const x = 3 * remaining ** 2 * t * 0.33 + 3 * remaining * t ** 2 * 0.68 + t ** 3
    if (x < progress) low = t
    else high = t
  }

  return 1 - (1 - (low + high) / 2) ** 3
}

export function CountUp({ value, formatValue = formatInteger }: CountUpProps) {
  const textRef = useRef<HTMLSpanElement>(null)
  const displayedValue = useRef(0)
  const hasEntered = useRef(false)

  useLayoutEffect(() => {
    const text = textRef.current
    if (!text) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frameId = 0
    let observer: IntersectionObserver | undefined

    const display = (nextValue: number) => {
      displayedValue.current = nextValue
      const formatted = formatValue(nextValue)
      if (text.textContent !== formatted) text.textContent = formatted
    }

    const animate = () => {
      window.cancelAnimationFrame(frameId)
      if (reduceMotion.matches) {
        display(value)
        return
      }

      const from = displayedValue.current
      display(from)
      if (!hasEntered.current || from === value) return

      const start = performance.now()
      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / durationMs)
        if (progress === 1) {
          display(value)
          return
        }

        display(from + (value - from) * easeOut(progress))
        frameId = window.requestAnimationFrame(tick)
      }

      frameId = window.requestAnimationFrame(tick)
    }

    if (!hasEntered.current) {
      if (typeof IntersectionObserver === 'undefined') {
        hasEntered.current = true
      } else {
        observer = new IntersectionObserver(([entry]) => {
          if (!entry?.isIntersecting) return
          hasEntered.current = true
          observer?.disconnect()
          animate()
        })
        observer.observe(text)
      }
    }

    animate()
    reduceMotion.addEventListener('change', animate)
    return () => {
      window.cancelAnimationFrame(frameId)
      observer?.disconnect()
      reduceMotion.removeEventListener('change', animate)
    }
  }, [formatValue, value])

  return (
    <>
      <span ref={textRef} aria-hidden="true" className="tabular-nums" />
      <span className="sr-only">{formatValue(value)}</span>
    </>
  )
}
