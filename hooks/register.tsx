import type { EngineInterface, Register } from 'claude-code'

const SYSTEM = `You are Prompt Master. You rewrite a user's rough prompt for an AI coding/research assistant into a better prompt.
Rules:
- Keep the user's intent, facts, names, numbers, file paths and constraints exactly. Never invent requirements or details.
- Make it clear and specific: state the goal, relevant context, constraints, and what a good result looks like (deliverable/format).
- Fix spelling and grammar. Remove filler. Use short sections or bullets only when the request has several parts.
- If something important is ambiguous, add one line asking the assistant to check or ask about it rather than guessing.
- Write in the user's voice (first person), in the same language they used.
- Output ONLY the rewritten prompt: no preamble, no quotes, no explanation.`

let isBusy = false

async function run($: EngineInterface, given?: string): Promise<string> {
  if (isBusy) return 'Prompt Master is already working.'
  const rough = (given ?? (await $.prompt.read()).text).trim()
  if (!rough) return 'No draft found. Type /pm followed by your rough prompt.'

  isBusy = true
  $.ui.status('Prompt Master: rewriting…')
  try {
    const r = await $.model.complete({
      model: 'sonnet',
      system: SYSTEM,
      prompt: `Rewrite this prompt:\n\n<rough_prompt>\n${rough}\n</rough_prompt>`,
      maxTokens: 2000,
      timeoutMs: 60000,
    })
    if (!r.isAnswered) return 'Prompt Master could not reach the model. Your draft is unchanged.'
    const better = r.text.trim()
    const filled = await $.prompt.fill({ text: better, mode: 'replace' })
    return filled.isFilled
      ? 'Improved prompt placed in the box. Review it, then press Enter to send.'
      : `Here is the improved prompt:\n\n${better}`
  } finally {
    isBusy = false
    $.ui.status(undefined)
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

  on('command.run', { command: 'pm' }, async ($, e) => ({
    text: await run($, e.args.trim() || undefined),
  }))

  // The button's reply goes to a toast, since there is no command row to show it.
  on('ui.render', { component: 'AbovePrompt' }, ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const { Button } = $.ui.resolve(e)
    return <Button key="pm" label="✨ Prompt Master" variant="primary" onPress={async () => $.ui.toast(await run($))} />
  })
}
