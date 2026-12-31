# YTM IZU

Userscripts for **YouTube Music**: an AI-vs-human score for the song that is playing, optional auto-skip of likely-AI songs, a galaxy theme that follows each cover, and an optional shared log.

> Unofficial. Not affiliated with, endorsed by, or sponsored by YouTube or Google.

## What you get

- **IZU:OAS score (0 = human, 100 = AI)**, shown as a small diamond next to the song. It is built from visible evidence only: YouTube's "Marked as AI" label, community lists, who is credited, what public databases say about the artist, and wording in the video details. It is a hint, not a detector.
- **Auto-skip** for songs at or above a score you choose, only when the check is complete and trustworthy.
- **Release year** next to the artist.
- **Galaxy theme** (computer and phone): glass bar, particles, floating shapes, light tracks, twinkling stars, square layout, adaptive screen, and colours that follow each cover. **Every part has a switch** (Details → Settings), and *Original look* leaves YouTube Music untouched with only the diamond.
- **One-tap Report**: Details → Report → *AI* or *Human*. Nothing else to fill in.
- **My art**: keep a song, show a picture you chose instead of its cover.
- **Update notice** inside Details when a new version is out.
- **Shared sheet (optional)**: log finished checks to *your own* Google Sheet.

## Install

1. Install a userscript manager: [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. Open the links for your device and confirm. The scripts update themselves from here.

| Device | Install |
|---|---|
| Computer | [all-in-one](https://raw.githubusercontent.com/IZU2IZu/ytm-izu/main/ytm-izu-all-in-one.user.js) + [helper](https://raw.githubusercontent.com/IZU2IZu/ytm-izu/main/ytm-izu-lookup.user.js) |
| Phone (normal phone layout) | [phone script](https://raw.githubusercontent.com/IZU2IZu/ytm-izu/main/ytm-izu-phone.user.js) + [helper](https://raw.githubusercontent.com/IZU2IZu/ytm-izu/main/ytm-izu-lookup.user.js) |
| Shared sheet (optional) | [sheet script](https://raw.githubusercontent.com/IZU2IZu/ytm-izu/main/ytm-izu-shared-sheet.user.js), after [setting up the sheet](backends/sheet/) |

Do not install the all-in-one and the phone script on the same device.

**Not technical?** The [install page](https://izu-site.izu-community.workers.dev/) has big buttons. There is also a browser extension (`ytm-izu-extension.zip` on the [Releases](../../releases) page) that needs no userscript manager; it is an early version, installed through the browser's developer mode until it is in the stores.

## Using it

- **Click / tap the diamond** for Details. The **Score** page shows how the score was reached and has the action buttons; the **Settings** page has the switches, auto-skip and sharing.
- **Mark a song yourself:** Shift+click the diamond (phone: double-tap). It cycles automatic → human → AI.
- **Phone lock screen:** the score is added after the artist ("Artist · IZU:OAS 62").
- **Menu commands** (userscript manager icon): open settings, Full IZU look, Original look.

## Community list

Reports from the Report button go to a free [Cloudflare](backends/community-inbox/) inbox that checks them automatically and holds them for review until several devices agree. Accepted entries are public and read-only here:
**https://izu-community.izu-community.workers.dev/**

You can also add evidence-backed entries to [`lists/community.json`](lists/community.json) (see [CONTRIBUTING](CONTRIBUTING.md)). Automatic sharing of strong results is off by default (Settings → Community).

## Repository layout

| Path | What it is |
|---|---|
| `ytm-izu-*.user.js` | The userscripts. They stay in the root because installed copies update from these exact addresses. |
| `extension/` | Browser extension that bundles the scripts (`python3 extension/build.py` builds the zip). |
| `docs/` | The simple install page (GitHub Pages). |
| `versions.json` | Latest versions, used by the update notice. |
| `lists/community.json` | Hand-reviewed community entries. |
| `backends/sheet/` | Apps Script for your own shared Google Sheet. |
| `backends/community-inbox/` | Cloudflare Worker + D1 database behind the public list (setup guide inside). |

## Privacy

- No account, no tracking, no analytics. Lookups go straight from your browser to public sources (iTunes, Last.fm, MusicBrainz, Wikipedia, Wikidata, Deezer, search engines and others).
- Sharing to the community list, if you turn it on, sends the channel ID, artist and song name, score, evidence text and a random device code. Report taps send the same. Addresses are only kept as a hash for rate limits.
- The sheet log only exists if you set up your own sheet, and goes only to your own link.

## Limits

- The score is **evidence-based, not a detector**. It can be wrong in both directions.
- The restyling depends on YouTube Music's current layout and may break when YouTube changes it.
- Auto-skip on a phone can be late with the screen off.

## Maintaining

Raise `@version` in the changed script and the same number in `versions.json`.

## License

[MIT](LICENSE). Please keep the copyright notice and credit **IZU** when you reuse the code.
