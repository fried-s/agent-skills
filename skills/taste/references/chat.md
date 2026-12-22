# Work chat (Slack and Teams)

Model: short, scannable update for busy colleagues or customers. People skip long chat messages, so every word must earn its place. Any language.

## Structure

1. **Optional screenshot or attachment** -- let the image carry tables, statuses and numbers.
2. **One short, informal opening sentence** -- first person (`ik`/`we`), casual connector (`even`), what changed + why, with the link inline.
3. **Optional next steps** -- `Volgende stappen:` (or `Next steps:`) followed by a short numbered list of noun phrases, no final punctuation.

## Rules

1. **Short enough to read at a glance.** Cut everything that is not needed for the reader's next action.
2. **Never repeat what a screenshot or link already shows.** No bullet recap of rows visible in an attached image.
3. **No formal header.** Skip openers such as `Korte update:` or `Status update:`.
4. **Inline links, not bare URLs.** Link the object name (`in het dev [Dashboard](...)`).
5. **Backticks for technical names** -- skills, tools, branches, commands, flags.
6. **Noun phrases for list items.** No polite question sentences (`Kan iemand...`), no final periods.
7. **One subject per message.** Drop tangential questions or secondary topics; handle them separately.
8. **Plain tone.** No exclamation marks, emoji, filler or persuasion.

## Example

**Incorrect**

> Korte update voor de nieuwe import-flow: de 4 testorders zijn op dev binnengehaald en verwerkt.
>
> https://dev.example.com/dashboard
> - Order 1041 -> Goedgekeurd (EUR 138,36)
> - Order 1042 -> Handmatige check: bijlage ontbreekt
>
> Volgende stap om hier snel op door te pakken:
> 1. Kan een specialist deze 4 runs kort langslopen en aangeven of de uitkomst klopt?
> 2. Op basis daarvan leggen we de eerste regels vast en zetten we ze door als vaste tests.
> 3. Voor buitenlandse valuta horen we ook graag of we een extra koersbron moeten koppelen.

**Correct** *(with screenshot attached)*

> Ik heb de 4 testorders (1041, 1042, 1043 en 1044) even op dev binnengehaald en gedraaid met de nieuwe `invoice-check skill`, zodat we die makkelijk kunnen zien in het dev [Dashboard](https://dev.example.com/dashboard)
>
> Volgende stappen:
> 1. Validatie met een specialist (Eens / Oneens + verwachte uitkomst/bedrag)
> 2. Vastleggen beoordelingsregels
> 3. 4 cases doorzetten als vaste regressietests

## Final check

- Readable in under 10 seconds
- Nothing repeated from the screenshot
- One opening sentence plus at most 3-4 short numbered items
- No formal opener, bare URL, filler or unrelated side question
