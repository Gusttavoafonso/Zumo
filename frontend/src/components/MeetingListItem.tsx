import { ArrowRight, FileAudio, Mic } from 'lucide-react'
import { Link } from 'react-router-dom'
import { DiscordIcon, NotionIcon, ObsidianIcon } from './icons/IntegrationIcons'
import { StatusBadge } from './ui/Badge'
import { formatMeetingDate } from '../lib/utils'
import type { Meeting, MeetingExportStatus, MeetingStatus } from '../types/meeting'

const providers = [
  { id: 'obsidian', label: 'Obsidian', Icon: ObsidianIcon },
  { id: 'notion', label: 'Notion', Icon: NotionIcon },
  { id: 'discord', label: 'Discord', Icon: DiscordIcon },
] as const

const deliveryLabel: Record<MeetingExportStatus, string> = {
  synced: 'Sincronizado',
  pending: 'Pendente',
  failed: 'Falha no envio',
  not_attempted: 'Sem tentativa de envio',
}

const previewByStatus: Record<MeetingStatus, string> = {
  received: 'Aguardando envio do áudio.',
  audio_uploaded: 'Áudio pronto para processar.',
  transcribing: 'Transcrevendo áudio…',
  transcribed: 'Transcrição pronta. Resumo pendente.',
  processing: 'Gerando resumo e tarefas…',
  completed: 'Resumo indisponível.',
  failed: 'Falha no processamento.',
}

const formatMinutes = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }).format

export function MeetingListItem({ meeting }: { meeting: Meeting }) {
  const recording = meeting.source === 'recording'
  const SourceIcon = recording ? Mic : FileAudio
  const duration = meeting.duration_seconds ?? meeting.audio?.duration_seconds
  const tasks =
    meeting.tasks_count ??
    (meeting.summary && 'tasks' in meeting.summary
      ? meeting.summary.tasks.length
      : (meeting.summary?.tasks_count ?? 0))
  const decisions =
    meeting.decisions_count ??
    (meeting.summary && 'decisions' in meeting.summary
      ? meeting.summary.decisions.length
      : 0)
  const preview =
    meeting.summary_preview?.trim() ||
    meeting.summary?.summary?.trim() ||
    meeting.summary?.objective?.trim() ||
    previewByStatus[meeting.status]

  return (
    <Link
      to={`/meetings/${meeting.id}`}
      className="group flex min-w-0 items-start gap-3 px-4 py-4 hover:bg-surface/40 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand motion-safe:transition-colors sm:px-5"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface text-brand">
        <SourceIcon aria-hidden="true" className="h-4 w-4" />
        <span className="sr-only">{recording ? 'Gravação' : 'Arquivo de áudio'}</span>
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-start justify-between gap-2">
          <h3 className="min-w-0 flex-1 break-words font-sans text-sm font-semibold text-ink group-hover:text-brand-dark">
            {meeting.title}
          </h3>
          <div className="flex shrink-0 gap-1">
            {providers.map(({ id, label, Icon }) => {
              const description = `${label}: ${deliveryLabel[meeting.exports?.[id] ?? 'not_attempted']}`
              return (
                <span
                  key={id}
                  title={description}
                  className="grid h-6 w-6 place-items-center rounded-md border border-slate-200 bg-slate-50 text-slate-600"
                >
                  <span aria-hidden="true">
                    <Icon className="h-3 w-3" />
                  </span>
                  <span className="sr-only">{description}</span>
                </span>
              )
            })}
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <time dateTime={meeting.created_at}>
              {formatMeetingDate(meeting.created_at)}
            </time>
            {duration != null && duration > 0 && (
              <span>
                <span className="sr-only">Duração </span>
                {formatMinutes(Math.max(1, duration / 60))} min
              </span>
            )}
            {tasks > 0 && (
              <span>
                {tasks} {tasks === 1 ? 'tarefa' : 'tarefas'}
              </span>
            )}
            {decisions > 0 && (
              <span>
                {decisions} {decisions === 1 ? 'decisão' : 'decisões'}
              </span>
            )}
          </div>
          {meeting.status !== 'completed' && (
            <StatusBadge
              status={meeting.status}
              className="ml-auto whitespace-nowrap motion-reduce:[&>span]:!animate-none"
            />
          )}
        </div>
        <p className="mt-1 line-clamp-1 text-xs text-muted">{preview}</p>
      </div>
      <ArrowRight
        aria-hidden="true"
        className="h-4 w-4 shrink-0 self-center text-muted group-hover:text-brand"
      />
    </Link>
  )
}
