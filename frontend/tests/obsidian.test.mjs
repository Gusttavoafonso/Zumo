import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { transformWithEsbuild } from 'vite'

test('exports a safe note name and the full Markdown in an Obsidian URI', async () => {
  const source = await readFile(
    new URL('../src/lib/obsidian.ts', import.meta.url),
    'utf8'
  )
  const { code } = await transformWithEsbuild(source, 'obsidian.ts', { format: 'esm' })
  const { buildObsidianUri, meetingMarkdownFilename } = await import(
    'data:text/javascript,' + encodeURIComponent(code)
  )

  const meeting = { id: 42, title: '../Reunião: A/B \\ Q?' }
  const markdown = '# Reunião & decisão\n\n1 + 2 = 3 # próximo passo\n'
  const uri = new URL(buildObsidianUri(meeting, markdown))

  assert.equal(uri.protocol, 'obsidian:')
  assert.equal(uri.hostname, 'new')
  assert.equal(uri.searchParams.get('file'), 'reunião-a-b-q-42.md')
  assert.equal(uri.searchParams.get('file'), meetingMarkdownFilename(meeting))
  assert.equal(uri.searchParams.get('content'), markdown)
  assert.match(uri.search, /%20/)
  for (const param of ['vault', 'path', 'overwrite', 'append']) {
    assert.equal(uri.searchParams.has(param), false)
  }
  assert.equal(meetingMarkdownFilename({ id: 7, title: '..\\/:😀' }), 'reuniao-7.md')
  assert.equal(
    meetingMarkdownFilename({ id: 8, title: 'a'.repeat(100) }),
    'a'.repeat(80) + '-8.md'
  )
})
