interface MeetingNote {
  id: number
  title: string
}

export function meetingMarkdownFilename({ id, title }: MeetingNote) {
  const slug = Array.from(
    title
      .normalize('NFC')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
  )
    .slice(0, 80)
    .join('')
    .replace(/^-|-$/g, '')

  return `${slug || 'reuniao'}-${id}.md`
}

export function buildObsidianUri(meeting: MeetingNote, markdown: string) {
  const query = new URLSearchParams({
    file: meetingMarkdownFilename(meeting),
    content: markdown,
  })
  return `obsidian://new?${query.toString().replace(/\+/g, '%20')}`
}
