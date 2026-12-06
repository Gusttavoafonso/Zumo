import assert from 'node:assert/strict'
import process from 'node:process'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

test('groups naive UTC and explicit offsets by the same local day as the displayed date', async () => {
  process.env.TZ = 'America/Sao_Paulo'
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    configFile: false,
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, watch: null },
  })

  try {
    const [{ groupMeetings }, { formatMeetingDate }] = await Promise.all([
      server.ssrLoadModule('/src/lib/meetingList.ts'),
      server.ssrLoadModule('/src/lib/utils.ts'),
    ])
    const now = new Date('2026-03-10T12:00:00-03:00')
    const previousDay = new Date('2026-03-09T12:00:00-03:00')
    const meetings = [
      { id: 1, created_at: '2026-03-10T02:15:00' },
      { id: 2, created_at: '2026-03-10T02:15:00Z' },
      { id: 3, created_at: '2026-03-09T23:15:00-03:00' },
      { id: 4, created_at: '2026-03-10T03:15:00Z' },
    ].map((meeting) => ({ ...meeting, title: 'Reunião', status: 'completed' }))

    const groups = groupMeetings(meetings, '', 'all', 'recent', now)
    assert.deepEqual(
      groups.map(({ label, meetings }) => [label, meetings.map(({ id }) => id)]),
      [
        ['Hoje', [4]],
        ['Esta semana', [3, 2, 1]],
      ]
    )
    for (const meeting of meetings.slice(0, 3)) {
      assert.equal(
        formatMeetingDate(meeting.created_at),
        formatMeetingDate(previousDay.toISOString())
      )
    }
    assert.equal(
      formatMeetingDate(meetings[3].created_at),
      formatMeetingDate(now.toISOString())
    )
  } finally {
    await server.close()
  }
})
