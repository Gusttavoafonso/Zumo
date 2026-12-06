import { forwardRef, InputHTMLAttributes, ReactNode } from 'react'
import { Search, X } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  leftIcon?: ReactNode
  rightIcon?: ReactNode
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, leftIcon, rightIcon, type = 'text', ...props }, ref) => {
    return (
      <div className="relative flex items-center w-full">
        {leftIcon && (
          <div className="absolute left-3.5 text-muted pointer-events-none flex items-center justify-center">
            {leftIcon}
          </div>
        )}
        <input
          ref={ref}
          type={type}
          className={cn(
            'w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-50',
            leftIcon && 'pl-10',
            rightIcon && 'pr-10',
            className
          )}
          {...props}
        />
        {rightIcon && (
          <div className="absolute right-3.5 text-muted pointer-events-none flex items-center justify-center">
            {rightIcon}
          </div>
        )}
      </div>
    )
  }
)

Input.displayName = 'Input'

export interface SearchInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type'
> {
  onClear?: () => void
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  ({ className, onClear, value, ...props }, ref) => {
    const canClear = Boolean(onClear && value)
    return (
      <div className="relative mx-auto flex w-full max-w-xl items-center">
        <div className="pointer-events-none absolute left-4 text-muted/80">
          <Search className="h-4 w-4 text-ink/60" aria-hidden="true" />
        </div>
        <input
          ref={ref}
          type="text"
          className={cn(
            'h-11 w-full rounded-xl border border-slate-200 bg-white pl-11 text-sm text-ink shadow-sm placeholder:text-muted/70 transition-all focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20',
            canClear ? 'pr-11' : 'pr-4',
            className
          )}
          value={value}
          placeholder="Buscar reunião..."
          {...props}
        />
        {canClear && (
          <button
            type="button"
            aria-label="Limpar busca"
            className="absolute right-1 grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-surface hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
            onClick={onClear}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    )
  }
)

SearchInput.displayName = 'SearchInput'
