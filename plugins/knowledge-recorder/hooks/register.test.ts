import { expect, test } from 'claude-code/testing'

const START = { cwd: '/', surface: 'terminal', isInteractive: true } as const

test('registers a background recorder limited to the Notion tools', async ($, on) => {
  let spec: Record<string, unknown> | undefined
  on('agent.register', (_, e) => {
    spec = e as unknown as Record<string, unknown>
    return { value: { agent: 'knowledge-recorder:recorder' } }
  })
  on('command.register', () => ({ value: { command: 'record-knowledge' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start(START)

  expect(spec?.name).toBe('recorder')
  expect(spec?.background).toBe(true)
  expect(spec?.tools).toEqual([
    'ToolSearch',
    'mcp__claude_ai_Notion__notion-search',
    'mcp__claude_ai_Notion__notion-fetch',
    'mcp__claude_ai_Notion__notion-create-pages',
  ])
  expect(String(spec?.prompt)).toContain('Status: 必ず `Draft` にする')
})

test('adds the standing instruction to the system prompt', async ($, on) => {
  on('prompt.compose', () => ({ sections: [] }))

  const { sections } = await $.prompt.compose({
    model: 'test-model',
    promptModel: 'test-model',
    surfaces: [],
    tools: [],
    outputStyle: null,
    traits: [],
  })
  const section = sections.find(one => one.id.endsWith(':record'))

  expect(section?.scope).toBe('session')
  expect(section?.text).toContain(':recorder')
})
