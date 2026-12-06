import type { Meeting, SummaryResponse } from '../types/meeting'
import { formatMeetingDate, formatSecondsToTime } from './utils'

export function buildMarkdownExport(
  meeting: Meeting,
  summary: SummaryResponse | null,
  includeTranscript = true
): string {
  const lines: string[] = [`# ${meeting.title}`, '']
  lines.push(`- **Data:** ${formatMeetingDate(meeting.created_at)}`)
  lines.push(`- **Status:** ${meeting.status}`)
  lines.push('')

  if (summary) {
    if (summary.objective) {
      lines.push('## Objetivo', '', summary.objective, '')
    }
    if (summary.summary) {
      lines.push('## Resumo Executivo', '', summary.summary, '')
    }
    if (summary.key_points?.length) {
      lines.push('## Pontos Principais', '')
      for (const pt of summary.key_points) {
        lines.push(`- ${pt}`)
      }
      lines.push('')
    }
    if (summary.decisions?.length) {
      lines.push('## Decisões', '')
      for (const dec of summary.decisions) {
        lines.push(`- ${dec}`)
      }
      lines.push('')
    }
    if (summary.tasks?.length) {
      lines.push('## Tarefas', '')
      for (const t of summary.tasks) {
        const meta: string[] = []
        if (t.responsible) meta.push(`Responsável: ${t.responsible}`)
        if (t.deadline) meta.push(`Prazo: ${t.deadline}`)
        const suffix = meta.length ? ` (${meta.join(' • ')})` : ''
        lines.push(`- [ ] ${t.description}${suffix}`)
      }
      lines.push('')
    }
  }

  if (includeTranscript && meeting.transcript) {
    lines.push('## Transcrição', '')
    if (meeting.transcript.segments?.length) {
      for (const seg of meeting.transcript.segments) {
        lines.push(`- [${formatSecondsToTime(seg.start_time)}] ${seg.text}`)
      }
    } else if (meeting.transcript.content) {
      lines.push(meeting.transcript.content)
    }
    lines.push('')
  }

  return lines.join('\n')
}
