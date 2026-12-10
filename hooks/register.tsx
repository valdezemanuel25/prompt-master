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
const PREFIX = /^\s*pm:\s*/i
// Armed by the button where the app's prompt box can't be read (the desktop
// and mobile apps): the next message you send is rewritten on its way out.
let isArmed = false

async function improve($: EngineInterface, rough: string): Promise<string | null> {
  const r = await $.model.complete({
    model: 'sonnet',
    system: SYSTEM,
    prompt: `Rewrite this prompt:\n\n<rough_prompt>\n${rough}\n</rough_prompt>`,
    maxTokens: 2000,
    timeoutMs: 60000,
  })
  return r.isAnswered ? r.text.trim() || null : null
}

async function run($: EngineInterface, given?: string): Promise<string> {
  if (isBusy) return 'Prompt Master is already working.'
  const rough = (given ?? (await $.prompt.read()).text).trim()
  if (!rough) return 'No draft found. Type /pm followed by your rough prompt.'

  isBusy = true
  $.ui.status('Prompt Master: rewriting…')
  try {
    const better = await improve($, rough)
    if (!better) return 'Prompt Master could not reach the model. Your draft is unchanged.'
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

  // A message starting with "pm:" (any device), or any message while the
  // button is on, is rewritten before it is sent.
  on('prompt.submit', async ($, e, next) => {
    const hasPrefix = PREFIX.test(e.text)
    if (e.command || (!isArmed && !hasPrefix)) return next(e)
    if (!['composer', 'bridge', 'sdk'].includes(e.origin.kind)) {
      $.ui.log(`Prompt Master: left a message from "${e.origin.kind}" unchanged.`)
      return next(e)
    }
    const rough = e.text.replace(PREFIX, '').trim()
    if (!rough) return next(e)
    isArmed = false
    $.ui.invalidate('ui.render')
    $.ui.status('Prompt Master: rewriting before sending…')
    try {
      const better = await improve($, rough)
      $.ui.log(better ? `✨ Prompt Master sent this instead of your draft:\n\n${better}` : 'Prompt Master could not reach the model; your message was sent as typed.')
      return next({ ...e, text: better ?? rough })
    } finally {
      $.ui.status(undefined)
    }
  })

  on('ui.render', { component: 'AbovePrompt' }, ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const { Button } = $.ui.resolve(e)
    const setArmed = (value: boolean) => {
      isArmed = value
      $.ui.invalidate('ui.render')
    }
    const press = async () => {
      if (isArmed) return setArmed(false)
      if ((await $.prompt.read()).text.trim()) return $.ui.toast(await run($))
      setArmed(true)
      $.ui.toast('Prompt Master is on: press Enter and your message is rewritten before it is sent.')
    }
    return <Button key="pm" label={isArmed ? '✨ Prompt Master: on (click to cancel)' : '✨ Prompt Master'} variant="primary" onPress={press} />
  })
}
