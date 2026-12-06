import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AlertCircle, MessagesSquare, Plus, RefreshCw } from 'lucide-react'
import { fetchMeetings } from '../api/meetings'
import { MeetingListRow } from '../components/MeetingListRow'
import { SearchInput } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { useDebounce } from '../hooks/useDebounce'
import {
  groupMeetings,
  meetingFilters,
  type MeetingFilter,
  type MeetingSort,
} from '../lib/meetingList'
import { isMeetingInProgress } from '../types/meeting'

export function MeetingsList() {
  const navigate = useNavigate()
  const searchRef = useRef<HTMLInputElement>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filter, setFilter] = useState<MeetingFilter>('all')
  const [sort, setSort] = useState<MeetingSort>('recent')
  const [feedback, setFeedback] = useState<{
    kind: 'success' | 'error'
    message: string
  } | null>(null)
  const debouncedSearch = useDebounce(searchTerm)

  const {
    data: meetings,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['meetings'],
    queryFn: fetchMeetings,
    staleTime: 15_000,
    refetchInterval: (query) =>
      query.state.data?.some((meeting) => isMeetingInProgress(meeting.status))
        ? 4000
        : false,
  })

  const search = searchTerm.trim() ? debouncedSearch : ''
  const groups = useMemo(
    () => groupMeetings(meetings ?? [], search, filter, sort),
    [meetings, search, filter, sort]
  )
  const hasFilters = Boolean(searchTerm.trim()) || filter !== 'all'

  function clearFilters() {
    setSearchTerm('')
    setFilter('all')
    setSort('recent')
    searchRef.current?.focus()
  }

  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-sans text-3xl font-bold tracking-tight text-ink">Reuniões</h1>
        <div className="flex items-center gap-2">
          {isFetching && !isLoading && (
            <span className="flex items-center gap-1.5 text-xs text-muted">
              <RefreshCw
                className="h-3.5 w-3.5 text-brand motion-safe:animate-spin"
                aria-hidden="true"
              />
              Atualizando…
            </span>
          )}
          <Button
            onClick={() => navigate('/meetings/new')}
            size="sm"
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            type="button"
          >
            Nova Reunião
          </Button>
        </div>
      </div>

      <div className="mb-6 space-y-3">
        <SearchInput
          ref={searchRef}
          value={searchTerm}
          onClear={() => {
            setSearchTerm('')
            searchRef.current?.focus()
          }}
          onChange={(event) => setSearchTerm(event.target.value)}
          aria-label="Buscar reuniões"
          placeholder="Buscar por título ou resumo"
          className="min-w-0"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Filtrar reuniões"
            className="flex flex-wrap items-center gap-2"
          >
            {meetingFilters.map(({ value, label }) => (
              <Button
                key={value}
                type="button"
                variant={filter === value ? 'secondary' : 'outline'}
                size="sm"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {label}
              </Button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs text-muted">
            Ordenar por
            <select
              value={sort}
              onChange={(event) =>
                setSort(event.target.value === 'duration' ? 'duration' : 'recent')
              }
              className="h-8 rounded-lg border border-subtle-border bg-white px-2 text-xs text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
            >
              <option value="recent">Mais recentes</option>
              <option value="duration">Maior duração</option>
            </select>
          </label>
        </div>
      </div>

      <div
        role="status"
        className={
          feedback?.kind === 'success'
            ? 'mb-4 rounded-xl border border-subtle-border bg-surface px-4 py-3 text-sm text-ink'
            : 'sr-only'
        }
      >
        {feedback?.kind === 'success' ? feedback.message : ''}
      </div>
      {feedback?.kind === 'error' && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {feedback.message}
        </p>
      )}

      {isLoading ? (
        <Card className="divide-y divide-slate-100 p-4" role="status">
          <span className="sr-only">Carregando reuniões…</span>
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="flex items-center gap-4 px-2 py-4 motion-safe:animate-pulse"
              aria-hidden="true"
            >
              <div className="h-10 w-10 shrink-0 rounded-xl bg-slate-200/70" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-1/3 rounded bg-slate-200/80" />
                <div className="h-3 w-2/3 rounded bg-slate-100" />
              </div>
              <div className="h-8 w-16 rounded bg-slate-100 sm:w-24" />
            </div>
          ))}
        </Card>
      ) : isError && !meetings ? (
        <Card className="border-rose-200 bg-rose-50/30 p-8 text-center">
          <AlertCircle
            className="mx-auto mb-4 h-8 w-8 text-rose-600"
            aria-hidden="true"
          />
          <h2 className="mb-1 font-sans text-base font-semibold text-ink">
            Não foi possível carregar as reuniões
          </h2>
          {error instanceof Error && (
            <p className="mb-4 text-sm text-muted">{error.message}</p>
          )}
          <Button variant="outline" onClick={() => void refetch()}>
            Tentar novamente
          </Button>
        </Card>
      ) : groups.length === 0 ? (
        <Card className="px-4 py-10 text-center">
          <MessagesSquare
            className="mx-auto mb-4 h-8 w-8 text-brand"
            aria-hidden="true"
          />
          <h2 className="mb-4 font-sans text-lg font-bold text-ink">
            {hasFilters
              ? 'Nenhuma reunião para estes filtros'
              : 'Nenhuma reunião cadastrada'}
          </h2>
          {hasFilters ? (
            <Button variant="outline" onClick={clearFilters}>
              Limpar filtros
            </Button>
          ) : (
            <Button onClick={() => navigate('/meetings/new')}>
              Criar primeira reunião
            </Button>
          )}
        </Card>
      ) : (
        <div className="space-y-6">
          {groups.map(({ label, meetings: entries }) => (
            <section key={label} aria-label={label}>
              <h2 className="mb-2 px-1 font-sans text-sm font-semibold text-muted">
                {label}
              </h2>
              <Card>
                <ul className="divide-y divide-subtle-border">
                  {entries.map((meeting) => (
                    <MeetingListRow
                      key={meeting.id}
                      meeting={meeting}
                      onFeedback={setFeedback}
                      focusList={() => searchRef.current?.focus()}
                    />
                  ))}
                </ul>
              </Card>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
