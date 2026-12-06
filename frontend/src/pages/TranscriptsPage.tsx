import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AlertCircle, ArrowRight, AudioLines, MessagesSquare } from 'lucide-react'
import { fetchMeetings } from '../api/meetings'
import { StatusBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { SearchInput } from '../components/ui/Input'
import { formatMeetingDate } from '../lib/utils'

function formatDurationLabel(seconds: number | null | undefined): string {
  if (!seconds || seconds <= 0) return '—'
  const rounded = Math.max(1, Math.round(seconds))
  if (rounded < 60) return `${rounded}s`
  const mins = Math.floor(rounded / 60)
  const secs = rounded % 60
  return secs === 0 ? `${mins} min` : `${mins}m ${secs}s`
}

export function TranscriptsPage() {
  const searchRef = useRef<HTMLInputElement>(null)
  const [searchTerm, setSearchTerm] = useState('')

  const {
    data: meetings,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['meetings'],
    queryFn: fetchMeetings,
    staleTime: 15_000,
  })

  const transcribedMeetings = useMemo(() => {
    if (!meetings) return []
    const eligible = meetings.filter(
      (m) => m.status === 'completed' || m.status === 'transcribed'
    )
    const term = searchTerm.trim().toLowerCase()
    if (!term) return eligible
    return eligible.filter(
      (m) =>
        m.title.toLowerCase().includes(term) ||
        (m.summary?.summary && m.summary.summary.toLowerCase().includes(term)) ||
        (m.summary?.objective && m.summary.objective.toLowerCase().includes(term))
    )
  }, [meetings, searchTerm])

  function clearSearch() {
    setSearchTerm('')
    searchRef.current?.focus()
  }

  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-8 sm:py-10">
      <header className="mb-6">
        <h1 className="font-sans text-3xl font-bold tracking-tight text-ink">
          Transcrições
        </h1>
      </header>

      <div className="mb-6">
        <SearchInput
          ref={searchRef}
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          onClear={clearSearch}
          aria-label="Buscar transcrições"
          placeholder="Buscar por título ou resumo"
          className="min-w-0"
        />
      </div>

      {isLoading ? (
        <Card className="divide-y divide-subtle-border p-4" role="status">
          <span className="sr-only">Carregando transcrições…</span>
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="flex items-center gap-4 px-2 py-4 motion-safe:animate-pulse"
              aria-hidden="true"
            >
              <div className="h-10 w-10 shrink-0 rounded-xl bg-slate-200/70" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-1/3 rounded bg-slate-200/80" />
                <div className="h-3 w-2/3 rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </Card>
      ) : isError ? (
        <Card className="border-rose-200 bg-rose-50/30 p-8 text-center">
          <AlertCircle
            className="mx-auto mb-4 h-8 w-8 text-rose-600"
            aria-hidden="true"
          />
          <h2 className="mb-1 font-sans text-base font-semibold text-ink">
            Não foi possível carregar as transcrições
          </h2>
          <p className="mb-4 text-sm text-muted">
            Verifique se o servidor está ativo e tente novamente.
          </p>
          <Button variant="outline" onClick={() => void refetch()}>
            Tentar novamente
          </Button>
        </Card>
      ) : transcribedMeetings.length === 0 ? (
        <Card className="px-4 py-10 text-center">
          <AudioLines className="mx-auto mb-4 h-8 w-8 text-brand" aria-hidden="true" />
          <h2 className="mb-4 break-words font-sans text-lg font-bold text-ink">
            {searchTerm.trim()
              ? `Nenhuma transcrição para “${searchTerm}”`
              : 'Nenhuma transcrição disponível'}
          </h2>
          {searchTerm.trim() ? (
            <Button variant="outline" onClick={clearSearch}>
              Limpar busca
            </Button>
          ) : (
            <Link
              to="/meetings"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary-btn px-4 text-sm font-medium text-white shadow-sm hover:bg-primary-btn-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 active:bg-primary-btn-active motion-safe:transition-colors"
            >
              <MessagesSquare className="h-4 w-4" aria-hidden="true" />
              Ir para Reuniões
            </Link>
          )}
        </Card>
      ) : (
        <Card>
          <ul className="divide-y divide-subtle-border">
            {transcribedMeetings.map((meeting) => (
              <li key={meeting.id}>
                <Link
                  to={`/meetings/${meeting.id}`}
                  aria-label={`Ler transcrição: ${meeting.title}`}
                  className="group flex min-w-0 items-start gap-3 px-4 py-4 hover:bg-surface/40 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand motion-safe:transition-colors sm:px-5"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface text-brand">
                    <AudioLines className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="break-words font-sans text-sm font-semibold text-ink group-hover:text-brand-dark">
                      {meeting.title}
                    </h3>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                      <time dateTime={meeting.created_at}>
                        {formatMeetingDate(meeting.created_at)}
                      </time>
                      <span>
                        <span className="sr-only">Duração </span>
                        {formatDurationLabel(meeting.audio?.duration_seconds)}
                      </span>
                      <StatusBadge
                        status={meeting.status}
                        className="whitespace-nowrap sm:ml-auto"
                      />
                    </div>
                    {meeting.summary?.summary && (
                      <p className="mt-1 line-clamp-2 text-xs text-muted">
                        {meeting.summary.summary}
                      </p>
                    )}
                  </div>
                  <span
                    aria-hidden="true"
                    className="flex shrink-0 items-center gap-2 self-center text-muted group-hover:text-brand"
                  >
                    <span className="hidden text-xs font-medium sm:inline">
                      Ler transcrição
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}
