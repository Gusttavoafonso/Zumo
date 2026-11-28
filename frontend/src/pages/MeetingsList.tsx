import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AlertCircle, MessagesSquare, Plus, RefreshCw } from 'lucide-react'
import { fetchMeetings } from '../api/meetings'
import { MeetingListItem } from '../components/MeetingListItem'
import { SearchInput } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { isMeetingInProgress } from '../types/meeting'

export const MeetingsList: React.FC = () => {
  const navigate = useNavigate()
  const [searchTerm, setSearchTerm] = useState('')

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
    staleTime: 1000 * 15,
    refetchInterval: (query) => {
      const list = query.state.data
      if (!list) return false
      const hasActive = list.some((meeting) => isMeetingInProgress(meeting.status))
      return hasActive ? 4000 : false
    },
  })

  const filteredMeetings = useMemo(() => {
    if (!meetings) return []
    const term = searchTerm.toLowerCase().trim()
    if (!term) return meetings
    return meetings.filter(
      (m) =>
        m.title.toLowerCase().includes(term) ||
        (m.summary_preview && m.summary_preview.toLowerCase().includes(term)) ||
        (m.summary?.summary && m.summary.summary.toLowerCase().includes(term)) ||
        (m.summary?.objective && m.summary.objective.toLowerCase().includes(term))
    )
  }, [meetings, searchTerm])

  return (
    <div className="flex-1 px-8 py-10 max-w-5xl mx-auto w-full">
      {/* Page Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink font-sans">
            Reuniões
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {isFetching && !isLoading && (
            <span className="text-xs text-muted flex items-center gap-1.5 animate-pulse">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-brand" />
              Atualizando...
            </span>
          )}
          <Button
            onClick={() => navigate('/meetings/new')}
            size="sm"
            leftIcon={<Plus className="w-4 h-4" />}
            className="md:hidden"
          >
            Nova
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="mb-8">
        <SearchInput
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Buscar reunião..."
        />
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <Card className="p-4 divide-y divide-slate-100">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="py-4 px-4 flex items-center gap-5 animate-pulse">
              <div className="w-14 h-14 rounded-xl bg-slate-200/70 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-slate-200/80 rounded w-1/3" />
                <div className="h-3 bg-slate-100 rounded w-2/3" />
              </div>
              <div className="w-24 h-8 bg-slate-100 rounded hidden sm:block" />
              <div className="w-24 h-10 bg-slate-200/70 rounded-xl" />
            </div>
          ))}
        </Card>
      ) : isError ? (
        <Card className="p-8 text-center border-rose-200 bg-rose-50/30">
          <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-ink mb-1">
            Não foi possível carregar as reuniões
          </h3>
          <p className="text-sm text-muted max-w-md mx-auto mb-6">
            {error instanceof Error
              ? error.message
              : 'Verifique se o backend está em execução na porta 8000.'}
          </p>
          <Button
            variant="outline"
            onClick={() => refetch()}
            leftIcon={<RefreshCw className="w-4 h-4" />}
          >
            Tentar novamente
          </Button>
        </Card>
      ) : filteredMeetings.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-surface text-brand flex items-center justify-center mx-auto mb-4">
            <MessagesSquare className="w-8 h-8 stroke-[1.5]" />
          </div>
          <h3 className="text-lg font-bold text-ink font-sans mb-1">
            {searchTerm
              ? `Nenhuma reunião para “${searchTerm}”`
              : 'Nenhuma reunião cadastrada'}
          </h3>
          {searchTerm ? (
            <Button variant="outline" onClick={() => setSearchTerm('')}>
              Limpar busca
            </Button>
          ) : (
            <Button
              onClick={() => navigate('/meetings/new')}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Criar primeira reunião
            </Button>
          )}
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-subtle-border">
            {filteredMeetings.map((meeting) => (
              <li key={meeting.id}>
                <MeetingListItem meeting={meeting} />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}
