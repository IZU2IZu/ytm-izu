# Contributing

## Report a channel or artist (the shared community list)

The scripts read `lists/community.json`. Entries there raise or lower the score of a song:
- an **AI** entry gives the song an IZU:OAS of 92,
- a **human** entry gives it 8.

How to add one:
1. In the Details panel of the script, tap **Report**, then **AI** or **Human**. That is all: no account needed, the script adds the details. (For a report with written evidence you can still use *Issues → New issue → Report a channel or artist*.)
2. Fill in **evidence**. No evidence, no entry.
3. A maintainer accepts it when there is clear evidence, or when two independent reports agree, and adds it to `lists/community.json`:

```json
{ "type": "ai", "channelId": "UC...", "name": "Artist name", "evidence": "Channel description says: made with Suno", "reports": 2 }
```

`type` is `ai` or `human`. `channelId` and/or `name` must be given. `evidence` is required (a short sentence or a link).

You can also open a pull request that edits `lists/community.json` directly.

## Rules

- Be fair. These labels affect real people. Disagreements are settled by evidence, not by votes.
- An entry can be removed when new evidence shows it is wrong. Artists may ask to be removed or corrected by opening an issue.
- The score itself stays a hint, not a verdict.
