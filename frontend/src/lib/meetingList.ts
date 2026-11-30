import { isMeetingInProgress, type Meeting } from '../types/meeting'
import { parseUtcDate } from './utils'

export const meetingFilters = [
  { value: 'all', label: 'Todas' },
  { value: 'attention', label: 'Em andamento/Atenção' },
  { value: 'tasks', label: 'Com tarefas' },
  { value: 'unexported', label: 'Não exportadas' },
] as const

export type MeetingFilter = (typeof meetingFilters)[number]['value']
export type MeetingSort = 'recent' | 'duration'

const labels = ['Em andamento/Atenção', 'Hoje', 'Esta semana', 'Este mês', 'Anteriores']

export const meetingProviders = [
  { id: 'obsidian', label: 'Obsidian' },
  { id: 'notion', label: 'Notion' },
  { id: 'discord', label: 'Discord' },
] as const

export type MeetingProvider = (typeof meetingProviders)[number]['id']

export function getMeetingTasksCount(meeting: Meeting) {
  const summary = meeting.summary
  return (
    meeting.tasks_count ??
    (summary && 'tasks' in summary ? summary.tasks.length : (summary?.tasks_count ?? 0))
  )
}

export function getMeetingDuration(meeting: Meeting) {
  return meeting.duration_seconds ?? meeting.audio?.duration_seconds
}

function searchable(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR')
}

function matchesFilter(meeting: Meeting, filter: MeetingFilter) {
  switch (filter) {
    case 'all':
      return true
    case 'attention':
      return meeting.status !== 'completed'
    case 'tasks':
      return getMeetingTasksCount(meeting) > 0
    case 'unexported':
      return (
        meeting.status === 'completed' &&
        !meetingProviders.every(({ id }) => meeting.exports?.[id] === 'synced')
      )
  }
}

export function groupMeetings(
  meetings: Meeting[],
  search: string,
  filter: MeetingFilter,
  sort: MeetingSort,
  now = new Date()
) {
  const term = searchable(search.trim())
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const week = new Date(today)
  week.setDate(today.getDate() - ((today.getDay() + 6) % 7))
  const month = new Date(now.getFullYear(), now.getMonth(), 1)
  const groups = labels.map((label) => ({
    label,
    entries: [] as {
      meeting: Meeting
      timestamp: number
    }[],
  }))

  for (const meeting of meetings) {
    if (!matchesFilter(meeting, filter)) continue
    if (
      term &&
      !searchable(meeting.title).includes(term) &&
      !searchable(meeting.summary_preview ?? '').includes(term)
    )
      continue

    const date = parseUtcDate(meeting.created_at)
    const highlighted = isMeetingInProgress(meeting.status) || meeting.status === 'failed'
    const group = highlighted
      ? 0
      : date >= today
        ? 1
        : date >= week
          ? 2
          : date >= month
            ? 3
            : 4
    groups[group].entries.push({ meeting, timestamp: date.getTime() })
  }

  return groups
    .filter(({ entries }) => entries.length > 0)
    .map(({ label, entries }) => ({
      label,
      meetings: entries
        .sort((a, b) => {
          const durationDifference =
            sort === 'duration'
              ? (getMeetingDuration(b.meeting) ?? -1) -
                (getMeetingDuration(a.meeting) ?? -1)
              : 0
          return (
            durationDifference || b.timestamp - a.timestamp || b.meeting.id - a.meeting.id
          )
        })
        .map(({ meeting }) => meeting),
    }))
}
