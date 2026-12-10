# Prompt Master

A Claude Code mod that turns a rough prompt into a clear, specific one before you send it. It keeps your intent, names and
numbers, fixes spelling, and states the goal and the result you want.

- **`pm:` at the start of a message** (any device, including phones): the message is rewritten before it is sent, and a
  note shows exactly what was sent. Example: `pm: make me a dashbord for my trades`
- **`/pm <rough prompt>`**: rewrites that text and puts the result in the prompt box. `/pm` alone rewrites your current draft.
- **✨ Prompt Master button** above the prompt box. In the terminal it rewrites your current draft in the box; review it,
  then press Enter to send. Where the app's prompt box can't be read (the desktop and mobile apps), the click turns
  Prompt Master **on** instead: your next message is rewritten before it is sent. Click again to cancel. The phone app shows no button; use `pm:` there.

## Install

```
claude plugin install prompt-master --marketplace valdezemanuel25/prompt-master
```

Or at the Claude Code prompt: `/plugin install prompt-master --marketplace valdezemanuel25/prompt-master`, then pick the
user scope.
