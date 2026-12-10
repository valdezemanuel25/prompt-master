# Prompt Master

Type a rough prompt, then press the **✨ Prompt Master** button just above the prompt box. The mod sends your draft to Claude
with rewriting instructions and puts a clearer, more specific version back in the box, keeping your intent, names and
numbers. Review it and press Enter to send it. **Undo** puts your original draft back. You can also type `/pm` to rewrite the
current draft, or `/pm <rough text>` to rewrite that text.

## Install

At the prompt of a terminal session:

```
/plugin install prompt-master --marketplace valdezemanuel25/prompt-master
```

Answer `y` to add the marketplace, then pick the **user** scope so it loads in every session.

From a shell:

```
claude plugin install prompt-master --marketplace valdezemanuel25/prompt-master
```

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with
`valdezemanuel25/prompt-master`, then Add plugin.

This repository is private: installing needs a GitHub credential for github.com on that machine (an SSH key, or
`gh auth login` then `gh auth setup-git`).
