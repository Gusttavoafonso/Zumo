import React, { useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckSquare,
  Clock,
  Mic,
  Plus,
  RefreshCw,
  Upload,
  type LucideIcon,
} from 'lucide-react'
import { fetchAllTasks, fetchMeetingStats, retryMeeting } from '../api/meetings'
import { MeetingListItem } from '../components/MeetingListItem'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { CountUp } from '../components/ui/CountUp'
import { StatusBadge } from '../components/ui/Badge'
import { useRecordingContext } from '../context/RecordingContext'
import { useAuth } from '../contexts/AuthContext'
import { formatSecondsToTime } from '../lib/utils'
import { isMeetingInProgress } from '../types/meeting'

const formatMinuteNumber = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
  .format

const formatCount = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }).format

function formatAverageMinutes(minutes: number) {
  return `${formatMinuteNumber(minutes)} min`
}

const newMeetingLink =
  'inline-flex min-h-9 items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-safe:transition-colors'
const textLink =
  'inline-flex shrink-0 items-center gap-1.5 rounded text-xs font-semibold text-brand-dark hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'

function DashboardKpi({
  label,
  icon: Icon,
  value,
  detail,
  formatValue,
}: {
  label: string
  icon: LucideIcon
  value?: number
  detail: string
  formatValue?: (value: number) => string
}) {
  return (
    <Card className="flex h-full min-h-36 flex-col p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          {label}
        </p>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600">
          <Icon aria-hidden="true" className="h-4 w-4" />
        </span>
      </div>
      <p className="text-3xl font-bold font-sans text-ink">
        {value === undefined ? '--' : <CountUp value={value} formatValue={formatValue} />}
      </p>
      <p className="mt-auto pt-2 text-xs text-muted">{detail}</p>
    </Card>
  )
}

function RecordingActivity() {
  const { isRecording, isPaused, elapsedMs, resumeRecording } = useRecordingContext()
  const navigate = useNavigate()
  if (!isRecording && !isPaused) return null

  return (
    <Card className="flex flex-wrap items-center justify-between gap-3 border-brand/20 bg-surface/50 px-4 py-3">
      <div className="flex items-center gap-2 text-sm font-semibold text-ink">
        <Mic aria-hidden="true" className="h-4 w-4 text-brand" />
        {isPaused ? 'Gravação pausada' : 'Gravação em andamento'}
        <span className="text-xs tabular-nums text-muted">
          {formatSecondsToTime(elapsedMs / 1000)}
        </span>
      </div>
      <Button
        size="sm"
        type="button"
        onClick={() => {
          if (isPaused) resumeRecording()
          navigate('/meetings/new?tab=record')
        }}
      >
        {isPaused ? 'Retomar gravação' : 'Abrir gravação'}
      </Button>
    </Card>
  )
}

function PanelState({
  loading,
  message,
  retry,
}: {
  loading: boolean
  message: string
  retry?: () => void
}) {
  return (
    <div className="px-5 py-8 text-center text-sm text-muted">
      <p role={loading ? 'status' : retry ? 'alert' : undefined}>{message}</p>
      {retry && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="mt-3"
          onClick={retry}
        >
          Tentar novamente
        </Button>
      )}
    </div>
  )
}

export const DashboardPage: React.FC = () => {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const statsQuery = useQuery({
    queryKey: ['meetings-stats'],
    queryFn: fetchMeetingStats,
    staleTime: 15_000,
    refetchInterval: (query) => (query.state.data?.processing_meetings ? 4000 : false),
  })
  const tasksQuery = useQuery({
    queryKey: ['meetings-tasks'],
    queryFn: fetchAllTasks,
    staleTime: 15_000,
  })
  const stats = statsQuery.data
  const taskCount = stats?.total_tasks
  const processingCount = stats?.processing_meetings
  const previousStats = useRef<{ taskCount: number; processingCount: number }>()

  useEffect(() => {
    if (taskCount === undefined || processingCount === undefined) return
    const previous = previousStats.current
    previousStats.current = { taskCount, processingCount }
    if (
      previous &&
      (previous.taskCount !== taskCount ||
        (previous.processingCount > 0 && processingCount === 0))
    ) {
      void queryClient.invalidateQueries({ queryKey: ['meetings-tasks'] })
    }
  }, [processingCount, queryClient, taskCount])

  const retry = useMutation({
    mutationFn: retryMeeting,
    onSuccess: (_meeting, id) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['meetings-stats'] }),
        queryClient.invalidateQueries({ queryKey: ['meetings'] }),
        queryClient.invalidateQueries({ queryKey: ['meeting', id] }),
        queryClient.invalidateQueries({ queryKey: ['meeting-status', id] }),
      ]),
  })

  const recent = stats?.recent_meetings ?? []
  const processing = recent.find((meeting) => isMeetingInProgress(meeting.status))
  const failed = recent.find((meeting) => meeting.status === 'failed')
  const tasks = tasksQuery.data?.slice(0, 5) ?? []
  const firstName = user?.name.trim().split(/\s+/, 1)[0]
  const averageMinutes = stats
    ? stats.total_meetings > 0
      ? Math.max(0, stats.total_audio_seconds) / (stats.total_meetings * 60)
      : 0
    : undefined
  const meetingDetail = stats
    ? `${formatCount(stats.total_meetings)} ${stats.total_meetings === 1 ? 'reunião' : 'reuniões'} no total`
    : 'Reuniões no total'
  const averageDetail =
    averageMinutes === undefined
      ? 'Média por reunião'
      : `média ${formatAverageMinutes(averageMinutes)} por reunião`
  const taskDetail =
    taskCount === undefined
      ? 'Pendências abertas'
      : `${formatCount(taskCount)} ${taskCount === 1 ? 'pendência aberta' : 'pendências abertas'}`

  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-sans text-ink">
            {firstName ? `Olá, ${firstName}` : 'Dashboard'}
          </h1>
          <p className="mt-1 text-sm text-muted">
            Visão geral das suas gravações e tarefas.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/meetings/new?tab=record"
            className={`${newMeetingLink} border-primary-btn bg-primary-btn text-white hover:bg-primary-btn-hover`}
          >
            <Plus aria-hidden="true" className="h-4 w-4" /> Nova Reunião
          </Link>
          <Link
            to="/meetings/new?tab=upload"
            className={`${newMeetingLink} border-subtle-border bg-white text-ink hover:bg-surface`}
          >
            <Upload aria-hidden="true" className="h-4 w-4" /> Enviar Áudio
          </Link>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <DashboardKpi
          label="Reuniões"
          icon={CalendarDays}
          value={stats?.total_meetings}
          detail={meetingDetail}
        />
        <DashboardKpi
          label="Minutos por reunião"
          icon={Clock}
          value={averageMinutes}
          formatValue={formatAverageMinutes}
          detail={averageDetail}
        />
        <DashboardKpi
          label="Tarefas abertas"
          icon={CheckSquare}
          value={stats?.total_tasks}
          detail={taskDetail}
        />
      </div>

      <div className="space-y-2 [&:not(:empty)]:mb-6">
        <RecordingActivity />
        {processing && (
          <Card className="flex flex-wrap items-center justify-between gap-3 border-brand/20 px-4 py-3">
            <div className="min-w-0">
              <StatusBadge status={processing.status} />
              <p className="mt-1 break-words text-sm font-semibold text-ink">
                {processing.title}
              </p>
            </div>
            <Link to={`/meetings/${processing.id}`} className={textLink}>
              Ver processamento <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </Card>
        )}
        {failed && (
          <Card className="border-rose-200 px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                  <AlertCircle aria-hidden="true" className="h-3.5 w-3.5" /> Falha no
                  processamento
                </p>
                <p className="mt-1 break-words text-sm font-semibold text-ink">
                  {failed.title}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                isLoading={retry.isPending}
                onClick={() => retry.mutate(failed.id)}
                leftIcon={<RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />}
              >
                Tentar novamente
              </Button>
            </div>
            {retry.isError && (
              <p role="alert" className="mt-2 text-xs text-rose-700">
                {retry.error.message}
              </p>
            )}
          </Card>
        )}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card className="min-w-0 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle-border px-5 py-4">
            <h2 className="text-base font-bold font-sans text-ink">Reuniões recentes</h2>
            <Link to="/meetings" className={textLink}>
              Ver todas <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>
          {statsQuery.isLoading ? (
            <PanelState loading message="Carregando reuniões…" />
          ) : statsQuery.isError && !stats ? (
            <PanelState
              loading={false}
              message="Não foi possível carregar as reuniões."
              retry={() => void statsQuery.refetch()}
            />
          ) : recent.length === 0 ? (
            <PanelState loading={false} message="Nenhuma reunião cadastrada." />
          ) : (
            <ul className="divide-y divide-subtle-border">
              {recent.map((meeting) => (
                <li key={meeting.id}>
                  <MeetingListItem meeting={meeting} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="min-w-0 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle-border px-5 py-4">
            <h2 className="text-base font-bold font-sans text-ink">Tarefas abertas</h2>
            <Link to="/tasks" className={textLink}>
              Ver tarefas <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>
          {tasksQuery.isLoading ? (
            <PanelState loading message="Carregando tarefas…" />
          ) : tasksQuery.isError && !tasksQuery.data ? (
            <PanelState
              loading={false}
              message="Não foi possível carregar as tarefas."
              retry={() => void tasksQuery.refetch()}
            />
          ) : tasks.length === 0 ? (
            <PanelState loading={false} message="Nenhuma tarefa extraída." />
          ) : (
            <ul className="divide-y divide-subtle-border">
              {tasks.map((task) => (
                <li key={task.id}>
                  <Link
                    to={`/meetings/${task.meeting_id}`}
                    className="group block min-w-0 px-5 py-3 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand hover:bg-surface/40"
                  >
                    <p className="break-words text-sm font-semibold text-ink group-hover:text-brand-dark">
                      {task.description}
                    </p>
                    <p className="mt-1 break-words text-xs text-muted">
                      {[
                        task.meeting_title,
                        task.responsible,
                        task.deadline?.split('-').reverse().join('/'),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}
