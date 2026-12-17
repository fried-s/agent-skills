---
name: taste-text
description: Wording for documentation, blogs, emails, slides, websites, artifacts, UI text and diagrams, in the style of plain developer documentation. Noun phrases and standard terms, no sentences in titles or descriptions, no sales language. Use when writing or rewriting any of these, and for requests such as "formal terms", "docs style", "no sales talk" or "geen zinnen". Not for private messages, fiction or requested marketing copy.
---

# taste-text

Text part of `taste`. Model: reference documentation of a good developer tool. Precise, neutral, easy to scan. Any language.

## Rules

1. **Noun phrases** for titles, subtitles, descriptions, labels, list items and table cells. No final punctuation.
2. **Standard terms** of the field, one term per concept. Common word over jargon. Abbreviations in full at first use.
3. **Facts only:** function, input, output, requirements, limits, values. No benefits, superlatives, slogans, rhetorical questions or direct address.
4. **Structure over prose:** table for properties, numbered list for sequences, code block for commands, diagram for relations.
5. **Key information first.** One topic per section. No introduction, summary or repetition.
6. **Sentence case.** No exclamation marks, emoji or em dashes.

## Full sentences

Only where a fragment loses meaning:

- Steps: short imperatives, such as `Restart the server`
- Warnings, conditions, legal and medical text: complete meaning over brevity
- Cause or reasoning: one short factual sentence
- Blogs and emails: short, plain sentences in the body, rules above for titles and lists

Quotes, names and code: unchanged. Missing facts: a question or a marked gap, no invention.

## Formats

| Format | Form |
|---|---|
| Documentation | Purpose, requirements, steps, reference. Tables and code before text |
| Blog | Factual opening: topic, scope, result. Then summary list, choices with reasons, costs, limits. Own experience as fact, no anecdote |
| Email | Subject as topic. Request or news first, then context, then next step with date. One subject, friendly greeting |
| Report, proposal | Conclusion first, then facts, options and open points |
| Slides | Topic as title, one table, chart or diagram, or at most five list items. Explanation in the speaker notes |
| Website, artifact | Name as title, category and function as subtitle. Sections such as Installation, Usage, Configuration, Reference |
| UI text | Action on buttons (`Export`), object on labels (`API key`), cause and solution in errors |
| Diagram | Component names on boxes, transferred object or protocol on lines |

## Examples

| Incorrect | Correct |
|---|---|
| Get up and running in minutes! | Installation |
| Everything you need to manage your team | User and role management |
| We make sure your data is always safe | Encryption at rest (AES-256), daily backups |
| Our costs went down a lot this quarter | Q3 infrastructure costs: -18% |
| Zo werkt het | Werking |
| Vind razendsnel wat je zoekt | Zoekfunctie met filters op datum en type |

## Final check

- Titles and descriptions without verbs in a personal form
- No word whose only purpose is persuasion
- All facts, numbers, conditions and uncertainties of the source still present
- Clear to a reader without prior context
