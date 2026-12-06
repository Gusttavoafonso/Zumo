import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { MoreHorizontal } from 'lucide-react'
import { ApiError } from '../api/client'
import {
  deleteMeeting,
  fetchMeetingIntegrations,
  fetchMeetingSummary,
  renameMeeting,
  retryMeetingIntegrations,
} from '../api/meetings'
import { fetchIntegrationsSettings } from '../api/settings'
import { buildMarkdownExport } from '../lib/meetingMarkdown'
import { meetingProviders, type MeetingProvider } from '../lib/meetingList'
import { isMeetingInProgress, type Meeting } from '../types/meeting'
import { MeetingListItem } from './MeetingListItem'
import { Button } from './ui/Button'
import { Input } from './ui/Input'

type Feedback = { kind: 'success' | 'error'; message: string }
type Panel = 'actions' | 'export' | null

const actionClass =
  'w-full rounded-md px-3 py-2 text-left text-sm text-ink hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:text-muted'

export function MeetingListRow({
  meeting,
  onFeedback,
  focusList,
}: {
  meeting: Meeting
  onFeedback: (feedback: Feedback | null) => void
  focusList: () => void
}) {
  const queryClient = useQueryClient()
  const panelId = useId()
  const deleteTitleId = useId()
  const deleteDescriptionId = useId()
  const actionsRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const exportHeadingRef = useRef<HTMLParagraphElement>(null)
  const deleteRef = useRef<HTMLDialogElement>(null)
  const editorRef = useRef<HTMLInputElement>(null)
  const firstActionRef = useRef<HTMLButtonElement>(null)
  const [panel, setPanel] = useState<Panel>(null)
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState('')
  const [titleError, setTitleError] = useState('')
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const active = isMeetingInProgress(meeting.status)
  const canExport = meeting.status === 'completed'
  const canCopy = canExport || Boolean(meeting.summary)
  const exportOpen = panel === 'export' && canExport
  const {
    data: settings,
    isPending: settingsPending,
    isError: settingsError,
  } = useQuery({
    queryKey: ['settings-integrations'],
    queryFn: fetchIntegrationsSettings,
    enabled: exportOpen,
  })
  const {
    data: deliveries,
    isPending: deliveriesPending,
    isError: deliveriesError,
  } = useQuery({
    queryKey: ['meeting-integrations', meeting.id],
    queryFn: () => fetchMeetingIntegrations(meeting.id),
    enabled: exportOpen,
  })

  useEffect(() => {
    if (!panel) return
    if (panel === 'export') exportHeadingRef.current?.focus()
    else firstActionRef.current?.focus()

    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !actionsRef.current?.contains(event.target)) {
        setPanel(null)
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [panel])

  useEffect(() => {
    if (editing) editorRef.current?.focus()
  }, [editing])

  function closePanel() {
    setPanel(null)
    triggerRef.current?.focus()
  }

  function closeEditor() {
    setEditing(false)
    triggerRef.current?.focus()
  }

  async function refreshMeetings() {
    await Promise.all(
      [
        ['meetings'],
        ['meetings-stats'],
        ['meetings-tasks'],
        ['meeting', meeting.id],
        ['meeting-integrations', meeting.id],
      ].map((queryKey) => queryClient.invalidateQueries({ queryKey }))
    )
  }

  async function runAction(action: () => Promise<string>, fallback: string) {
    setBusy(true)
    onFeedback(null)
    try {
      const message = await action()
      onFeedback({ kind: 'success', message })
    } catch (error) {
      onFeedback({
        kind: 'error',
        message: error instanceof ApiError ? error.message : fallback,
      })
    } finally {
      setBusy(false)
    }
  }

  async function handleRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const clean = title.trim()
    if (!clean || [...clean].length > 255) {
      setTitleError('Informe um título com 1 a 255 caracteres.')
      editorRef.current?.focus()
      return
    }
    if (clean === meeting.title) {
      closeEditor()
      return
    }
    await runAction(async () => {
      await renameMeeting(meeting.id, clean)
      closeEditor()
      await refreshMeetings()
      if (!triggerRef.current) focusList()
      return 'Reunião renomeada.'
    }, 'Não foi possível renomear a reunião.')
  }

  function handleCopy() {
    closePanel()
    void runAction(async () => {
      if (!navigator.clipboard) throw new Error('Clipboard indisponível')
      const getMarkdown = async () => {
        try {
          const summary = await queryClient.fetchQuery({
            queryKey: ['meeting-summary', meeting.id],
            queryFn: () => fetchMeetingSummary(meeting.id),
          })
          return buildMarkdownExport(meeting, summary, false)
        } catch (error) {
          if (error instanceof ApiError && error.status === 404) {
            throw new ApiError('Ainda não há resumo disponível.', 404)
          }
          throw error
        }
      }
      const markdown = getMarkdown()
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard.write) {
        // Start the clipboard write within the click, even when the summary needs a fetch.
        const content = markdown.then((text) => new Blob([text], { type: 'text/plain' }))
        const item = new ClipboardItem({ 'text/plain': content })
        await Promise.all([markdown, navigator.clipboard.write([item]), content])
      } else {
        await navigator.clipboard.writeText(await markdown)
      }
      return 'Resumo copiado em Markdown.'
    }, 'Não foi possível copiar o resumo. Verifique a permissão da área de transferência.')
  }

  function handleExport(provider: MeetingProvider, label: string) {
    closePanel()
    void runAction(async () => {
      await retryMeetingIntegrations(meeting.id, [provider])
      await refreshMeetings()
      return `Exportação para ${label} solicitada.`
    }, 'Não foi possível solicitar a exportação.')
  }

  function handleDelete() {
    if (active || busy || deleting) return
    setDeleting(true)
    void runAction(async () => {
      try {
        await deleteMeeting(meeting.id)
        deleteRef.current?.close()
        focusList()
        await refreshMeetings()
        return 'Reunião excluída.'
      } catch (error) {
        deleteRef.current?.close()
        throw error
      } finally {
        setDeleting(false)
      }
    }, 'Não foi possível excluir a reunião.')
  }

  return (
    <li>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start">
        <MeetingListItem meeting={meeting} />
        <div
          ref={actionsRef}
          className="relative mr-2 mt-3 sm:mr-4"
          onBlur={(event) => {
            if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))
              setPanel(null)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && panel) {
              event.stopPropagation()
              closePanel()
            }
          }}
        >
          <Button
            ref={triggerRef}
            variant="ghost"
            className="h-10 w-10 !p-0"
            type="button"
            aria-label={`Ações de ${meeting.title}`}
            aria-expanded={panel !== null}
            aria-controls={panelId}
            aria-disabled={busy || editing}
            onClick={() => {
              if (!busy && !editing) setPanel(panel ? null : 'actions')
            }}
          >
            <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
          </Button>
          <div
            id={panelId}
            hidden={!panel}
            className="absolute right-0 top-full z-20 mt-1 w-56 rounded-xl border border-subtle-border bg-white p-1 shadow-card"
          >
            {panel === 'actions' && (
              <>
                <button
                  ref={firstActionRef}
                  type="button"
                  className={actionClass}
                  onClick={() => {
                    closePanel()
                    setTitle(meeting.title)
                    setTitleError('')
                    setEditing(true)
                  }}
                >
                  Renomear
                </button>
                <button
                  type="button"
                  className={actionClass}
                  disabled={!canExport}
                  onClick={() => setPanel('export')}
                >
                  {canExport ? 'Exportar…' : 'Exportar após a conclusão'}
                </button>
                <button
                  type="button"
                  className={actionClass}
                  disabled={!canCopy}
                  onClick={handleCopy}
                >
                  Copiar resumo em Markdown
                </button>
                <button
                  type="button"
                  className={`${actionClass} enabled:text-rose-700`}
                  disabled={active}
                  onClick={() => {
                    closePanel()
                    deleteRef.current?.showModal()
                  }}
                >
                  {active ? 'Exclusão bloqueada em andamento' : 'Excluir…'}
                </button>
              </>
            )}
            {panel === 'export' && (
              <>
                <p
                  ref={exportHeadingRef}
                  tabIndex={-1}
                  className="px-3 py-2 text-sm font-semibold text-ink"
                >
                  Exportar para
                </p>
                {settingsPending || deliveriesPending ? (
                  <p role="status" className="px-3 py-2 text-sm text-muted">
                    Carregando integrações…
                  </p>
                ) : settingsError || deliveriesError || !settings || !deliveries ? (
                  <p role="alert" className="px-3 py-2 text-sm text-rose-700">
                    Não foi possível consultar as integrações. Tente novamente.
                  </p>
                ) : (
                  meetingProviders.map(({ id, label }) => {
                    const status = deliveries.integrations.find(
                      (item) => item.provider === id
                    )?.status
                    const reason =
                      status === 'success' || meeting.exports?.[id] === 'synced'
                        ? 'Já exportada'
                        : status === 'running'
                          ? 'Envio em andamento'
                          : !settings[id].enabled
                            ? 'Integração desativada'
                            : null
                    return (
                      <button
                        key={id}
                        type="button"
                        className={actionClass}
                        disabled={Boolean(reason)}
                        onClick={() => handleExport(id, label)}
                      >
                        {label}
                        {reason && <span className="block text-xs">{reason}</span>}
                      </button>
                    )
                  })
                )}
                <button
                  type="button"
                  className={actionClass}
                  onClick={() => setPanel('actions')}
                >
                  Voltar
                </button>
              </>
            )}
          </div>
        </div>
      </div>
      {editing && (
        <form
          className="flex flex-col gap-2 px-4 pb-4 sm:flex-row sm:items-start sm:px-5"
          onSubmit={(event) => void handleRename(event)}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && !busy) closeEditor()
          }}
        >
          <div className="min-w-0 flex-1">
            <Input
              ref={editorRef}
              aria-label="Novo título"
              value={title}
              readOnly={busy}
              aria-invalid={Boolean(titleError)}
              onChange={(event) => {
                setTitle(event.target.value)
                setTitleError('')
              }}
            />
            {titleError && (
              <p role="alert" className="mt-1 text-sm text-rose-700">
                {titleError}
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={closeEditor}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Salvando…' : 'Salvar'}
            </Button>
          </div>
        </form>
      )}
      <dialog
        ref={deleteRef}
        aria-labelledby={deleteTitleId}
        aria-describedby={deleteDescriptionId}
        className="modal-dialog-enter m-auto w-[min(26rem,calc(100%-2rem))] rounded-2xl border border-subtle-border bg-white p-5 text-ink shadow-card backdrop:bg-slate-950/45"
        onCancel={(event) => {
          if (deleting) event.preventDefault()
        }}
      >
        <h3 id={deleteTitleId} className="font-sans text-lg font-semibold">
          Excluir reunião?
        </h3>
        <p id={deleteDescriptionId} className="mt-2 break-words text-sm text-muted">
          “{meeting.title}” e seus dados serão excluídos permanentemente.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button
            autoFocus
            type="button"
            variant="outline"
            disabled={deleting}
            onClick={() => deleteRef.current?.close()}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            variant="danger"
            disabled={active || deleting}
            onClick={handleDelete}
          >
            {deleting ? 'Excluindo…' : 'Excluir'}
          </Button>
        </div>
      </dialog>
    </li>
  )
}
