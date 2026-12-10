import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

const hasDraft = atom({ plugin: 'prompt-master', key: 'hasDraft' } as const, false)
const isBusy = atom({ plugin: 'prompt-master', key: 'isBusy' } as const, false)
const original = atom({ plugin: 'prompt-master', key: 'original' } as const, null)

const SYSTEM = `You are Prompt Master. You rewrite a user's rough prompt for an AI coding/research assistant into a better prompt.
Rules:
- Keep the user's intent, facts, names, numbers, file paths and constraints exactly. Never invent requirements or details.
- Make it clear and specific: state the goal, relevant context, constraints, and what a good result looks like (deliverable/format).
- Fix spelling and grammar. Remove filler. Use short sections or bullets only when the request has several parts.
- If something important is ambiguous, add one line asking the assistant to check or ask about it rather than guessing.
- Write in the user's voice (first person), in the same language they used.
- Output ONLY the rewritten prompt: no preamble, no quotes, no explanation.`

async function rewrite($: EngineInterface, rough: string): Promise<string | null> {
  const r = await $.model.complete({
    model: 'sonnet',
    system: SYSTEM,
    prompt: `Rewrite this prompt:\n\n<rough_prompt>\n${rough}\n</rough_prompt>`,
    maxTokens: 2000,
    timeoutMs: 60000,
  })
  return r.isAnswered ? r.text.trim() : null
}

async function run($: EngineInterface, given?: string): Promise<string> {
  if (await read($, isBusy)) return 'Prompt Master is already working.'
  const rough = (given ?? (await $.prompt.read()).text).trim()
  if (!rough) {
    $.ui.toast('Type a rough prompt first, then press Prompt Master.')
    return 'Nothing to rewrite: the prompt box is empty.'
  }
  await update($, isBusy, () => true)
  $.ui.status('Prompt Master: rewriting…')
  try {
    const better = await rewrite($, rough)
    if (!better) {
      $.ui.toast('Prompt Master could not reach the model. Your draft is unchanged.')
      return 'Rewrite failed; draft unchanged.'
    }
    await update($, original, () => rough)
    const filled = await $.prompt.fill({ text: better, mode: 'replace' })
    if (!filled.isFilled) {
      return `Here is the improved prompt (the box could not be filled):\n\n${better}`
    }
    $.ui.toast('Prompt improved. Review it, then press Enter to send.')
    return 'Improved prompt placed in the box.'
  } finally {
    $.ui.status(undefined)
    await update($, isBusy, () => false)
  }
}


export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'pm',
      description: 'Prompt Master: rewrite your draft (or the text after /pm) into a better prompt',
    })
    return next(e)
  })

  on('command.run', { command: 'pm' }, async ($, e) => {
    const text = await run($, e.args.trim() || undefined)
    return { text }
  })

  on('prompt.change', async ($, e, next) => {
    const has = e.text.trim().length > 0
    if ((await read($, hasDraft)) !== has) await update($, hasDraft, () => has)
    return next(e)
  })

  on('prompt.submit', ($, e, next) => {
    void update($, original, () => null).catch(() => {})
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || e.props.isWorking) return next(e)
    const draft = await read($, hasDraft)
    const before = await read($, original)
    if (!draft && !before) return next(e)
    const busy = await read($, isBusy)
    const { Box, Button, Text } = $.ui.resolve(e)
    return (
      <Box flexDirection="row" gap={1}>
        {busy ? (
          <Text dimColor>✨ Prompt Master is rewriting…</Text>
        ) : (
          <Button
            key="pm"
            label="✨ Prompt Master"
            variant="primary"
            onPress={() => run($)}
          />
        )}
        {before && !busy ? (
          <Button
            key="undo"
            label="Undo"
            variant="secondary"
            onPress={async () => {
              const back = await read($, original)
              if (back !== null) await $.prompt.fill({ text: back, mode: 'replace' })
              await update($, original, () => null)
            }}
          />
        ) : null}
      </Box>
    )
  })
}
