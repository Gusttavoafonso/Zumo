import React, { useId, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutGrid,
  MessagesSquare,
  CheckSquare,
  AudioLines,
  Settings,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'
import { ZumoLogo } from '../components/ZumoLogo'
import { Button } from '../components/ui/Button'
import { SlidingNav } from '../components/ui/SlidingNav'
import { Tooltip } from '../components/ui/Tooltip'
import { cn } from '../lib/utils'

interface NavItem {
  name: string
  to: string
  icon: React.ElementType
}

const navItems: NavItem[] = [
  { name: 'Dashboard', to: '/dashboard', icon: LayoutGrid },
  { name: 'Reuniões', to: '/meetings', icon: MessagesSquare },
  { name: 'Tarefas', to: '/tasks', icon: CheckSquare },
  { name: 'Transcrições', to: '/transcripts', icon: AudioLines },
  { name: 'Configurações', to: '/settings', icon: Settings },
]

interface AppNavigationProps {
  onNavigate?: () => void
  compact?: boolean
  suppressTooltipHover?: boolean
  headerAction?: React.ReactNode
}

export const AppNavigation: React.FC<AppNavigationProps> = ({
  onNavigate,
  compact = false,
  suppressTooltipHover,
  headerAction,
}) => {
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const handleLinkClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (
      !event.defaultPrevented &&
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey
    ) {
      onNavigate?.()
    }
  }

  return (
    <>
      {/* Brand Header */}
      <div
        className={cn(
          'mb-5 flex items-center gap-2',
          compact ? 'flex-col' : 'justify-between'
        )}
      >
        <Tooltip
          label="Zumo, Dashboard"
          enabled={compact}
          suppressHover={suppressTooltipHover}
        >
          <Link
            to="/dashboard"
            onClick={handleLinkClick}
            aria-label="Zumo, Dashboard"
            className={cn(
              'min-w-0 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
              compact
                ? 'hover:[&>img]:opacity-90 motion-safe:[&>img]:transition-opacity'
                : 'hover:opacity-90 motion-safe:transition-opacity'
            )}
          >
            {compact ? (
              <img
                src={import.meta.env.BASE_URL + 'zumo-favicon.png'}
                alt=""
                width={601}
                height={590}
                className="block h-7 w-auto"
              />
            ) : (
              <ZumoLogo size="sm" alt="" />
            )}
          </Link>
        </Tooltip>
        {headerAction}
      </div>

      {/* Main Action Button */}
      <div className="mb-4">
        <Tooltip
          label="Nova Reunião"
          enabled={compact}
          suppressHover={suppressTooltipHover}
        >
          <Button
            onClick={() => {
              navigate('/meetings/new')
              onNavigate?.()
            }}
            aria-label={compact ? 'Nova Reunião' : undefined}
            leftIcon={
              <Plus aria-hidden="true" className="h-3.5 w-3.5 shrink-0 stroke-[2.5]" />
            }
            className={cn(
              'h-9 w-full justify-center text-xs font-semibold shadow-sm',
              compact ? 'gap-0 px-0' : 'px-2 [&>span]:truncate'
            )}
          >
            {compact ? null : 'Nova Reunião'}
          </Button>
        </Tooltip>
      </div>

      {/* Navigation Links */}
      <SlidingNav
        label="Navegação do aplicativo"
        locationKey={pathname}
        className="flex flex-1 flex-col gap-0.5 [&>.sliding-nav-indicator]:max-w-full"
        indicatorClassName="bg-brand/15"
      >
        {navItems.map((item) => {
          const Icon = item.icon
          return (
            <Tooltip
              key={item.to}
              label={item.name}
              enabled={compact}
              suppressHover={suppressTooltipHover}
            >
              <NavLink
                to={item.to}
                onClick={handleLinkClick}
                aria-label={compact ? item.name : undefined}
                className={({ isActive }) =>
                  cn(
                    'flex items-center rounded-xl py-2 text-[13px] font-semibold motion-safe:transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-btn',
                    compact ? 'justify-center' : 'gap-3 px-3',
                    isActive
                      ? 'text-brand-dark hover:bg-brand/5 active:bg-brand/10'
                      : 'text-ink-light hover:text-ink hover:bg-slate-200/50 active:bg-surface-hover'
                  )
                }
              >
                <Icon aria-hidden="true" className="h-4 w-4 shrink-0 stroke-[2]" />
                <span className={compact ? 'sr-only' : 'truncate'}>{item.name}</span>
              </NavLink>
            </Tooltip>
          )
        })}
      </SlidingNav>
    </>
  )
}

export const Sidebar: React.FC = () => {
  const sidebarId = useId()
  const [expanded, setExpanded] = useState(true)
  const [suppressTooltipHover, setSuppressTooltipHover] = useState(false)
  const pointerInside = useRef(false)
  const toggleLabel = expanded ? 'Recolher barra lateral' : 'Expandir barra lateral'

  return (
    <aside
      id={sidebarId}
      onPointerEnter={(event) => {
        if (event.pointerType !== 'touch') pointerInside.current = true
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'touch') return

        pointerInside.current = false
        setSuppressTooltipHover(false)
      }}
      className={cn(
        'relative z-10 hidden min-h-screen shrink-0 select-none flex-col border-r border-[#DCE2FB] bg-surface px-3.5 py-4 motion-safe:transition-[width] motion-safe:duration-200 motion-safe:ease-out md:flex',
        expanded ? 'w-56' : 'w-16'
      )}
    >
      <AppNavigation
        compact={!expanded}
        suppressTooltipHover={suppressTooltipHover}
        headerAction={
          <Tooltip label={toggleLabel} suppressHover={suppressTooltipHover}>
            <button
              type="button"
              aria-label={toggleLabel}
              aria-expanded={expanded}
              aria-controls={sidebarId}
              onClick={() => {
                setSuppressTooltipHover(pointerInside.current)
                setExpanded((current) => !current)
              }}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-light hover:bg-surface-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand motion-safe:transition-colors"
            >
              <span className="t-icon-swap h-4 w-4">
                <PanelLeftClose
                  aria-hidden="true"
                  data-active={expanded}
                  className="t-icon h-4 w-4"
                />
                <PanelLeftOpen
                  aria-hidden="true"
                  data-active={!expanded}
                  className="t-icon h-4 w-4"
                />
              </span>
            </button>
          </Tooltip>
        }
      />
    </aside>
  )
}
