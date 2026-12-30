# YTM IZU

Userscripts for **YouTube Music** (music.youtube.com): an AI-vs-human score for the song that is playing, the release year, optional auto-skip of likely-AI songs, a galaxy-glass look that takes its colours from the cover, and an optional shared Google Sheet log. They run in your browser through a userscript manager. Nothing is sent anywhere except the lookups described below.

> Unofficial. Not affiliated with, endorsed by, or sponsored by YouTube or Google.

## What you get

- **IZU:OAS score (0 = human, 100 = AI).** Built from visible evidence only: the YouTube "Marked as AI" label, community lists of AI channels, whether the credited artist exists on other sites, release year, and so on. When nothing is proven, it says *unclear* (50) instead of guessing. The Details panel shows every step of the score.
- **Auto-skip** songs scoring at or above a limit you choose, only when the check is complete and trustworthy.
- **Release year** next to the artist.
- **Colours that follow the song** (one hue, light and deep shades) on the player, the Up-next marks and the menus. Grey covers give a grey theme.
- **Shared sheet (optional).** Each finished check can be logged to *your own* Google Sheet through *your own* Apps Script, so several devices share one record and can use it as a second opinion.
- **My art.** Keep the song, change the picture: save covers you like into a pool (one tap in Details), then show a picture from the pool instead of a song's own cover. Per song, reversible, nothing is downloaded: it only remembers the links.
- **Update notice.** The helper tells you when a new version is on GitHub.

## Install

Install a userscript manager first: [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/) (desktop Firefox/Chrome/Edge; Firefox for Android; Chromium-based Android browsers with extension support).

Then open each link on that device and confirm the install. Scripts update themselves from here.

| Device | Install these |
|---|---|
| **Laptop / PC** | [all-in-one](https://raw.githubusercontent.com/IZU2IZu/ytm-izu/main/ytm-izu-all-in-one.user.js) · [helper](https://raw.githubusercontent.com/IZU2IZu/ytm-izu/main/ytm-izu-lookup.user.js) · [shared sheet](https://raw.githubusercontent.com/IZU2IZu/ytm-izu/main/ytm-izu-shared-sheet.user.js) (optional) |
| **Phone** (normal phone layout) | [phone script](https://raw.githubusercontent.com/IZU2IZu/ytm-izu/main/ytm-izu-phone.user.js) · [helper](https://raw.githubusercontent.com/IZU2IZu/ytm-izu/main/ytm-izu-lookup.user.js) · [shared sheet](https://raw.githubusercontent.com/IZU2IZu/ytm-izu/main/ytm-izu-shared-sheet.user.js) (optional) |

Do not install the all-in-one and the phone script on the same device.

## Using it

- **Tap / click the gem** to open Details (the steps of the score, source list, auto-skip limit, update check, *Check again from scratch*).
- **Mark a song yourself:** Shift+click the gem on desktop, **double-tap** on phone. It cycles automatic → human → AI → automatic. A mark counts as your own call.
- **Gear in the gem:** show/hide the colour and particle controls. Right-click (phone: long-press) the gear for the auto-skip strip.
- **Phone lock screen:** the score is added next to the artist ("Artist · IZU:OAS 62"). Turn it off with `localStorage.setItem("izuLock","0")` in the page console.

## The shared sheet (optional)

1. Create a Google Sheet and open *Extensions → Apps Script*.
2. Paste [`IZU-sheet-all.gs`](IZU-sheet-all.gs) as the **only** file in the project (it has no keys or links in it), then *Deploy → New deployment → Web app*, execute as **you**, access **Anyone**.
3. Install the shared sheet script. On first use it asks for your web app link once per device and remembers it. **The link is never stored in this repository**; anyone who has it can write to your sheet, so do not publish it.

## Community list

People can report a channel or artist with one tap (*Report*, then *AI* or *Human*, in the Details panel). The script adds the details itself, and a report only goes live after several listeners agree or it has been checked. A GitHub issue form is still there for reports with written evidence. The accepted list is public at https://izu-community.izu-community.workers.dev/ . Accepted entries live in [`lists/community.json`](lists/community.json) and every device picks them up. See [CONTRIBUTING.md](CONTRIBUTING.md).

### Automatic sharing (optional, off by default)

In Details → *Share to the community* you can let your device send **strong** results to a public inbox: songs rated human at or below a limit you choose (**at most 60**) and AI at or above a limit (**at least 70**). Only finished, trustworthy checks of the real channel are sent (never re-uploads, never songs you marked yourself), with the evidence text and a random device code. Nothing about you or your listening history is sent.

The inbox ([`community-inbox/alternative-apps-script.gs`](IZU-community-inbox.gs)) checks every report by itself (format, score and evidence rules, daily limits per device) and groups reports per channel. Human entries pass automatically when 5 different devices agree. **AI entries need a person**, unless YouTube's own AI label or the channel's own admission is the evidence. Disagreeing reports ("conflict") always wait for a person.

## Privacy

- No account, no tracking, no analytics, no server of mine.
- Lookups go straight from your browser to public sources (for example iTunes, Last.fm, Genius, Discogs, MusicBrainz, Wikipedia and Wikidata, VocaDB, Deezer, Bandcamp, Netease and QQ Music, Bilibili, and the Bing, Baidu and DuckDuckGo search pages; the full list is the `@connect` lines at the top of the helper) to check whether an artist exists, and to `raw.githubusercontent.com` for the update check. Results are cached in your userscript manager's storage on your device.
- Automatic sharing (if you turn it on) sends the channel ID, artist and song name, score, evidence text and a random device code to the community inbox, nothing else.
- The sheet log only exists if you set up your own sheet, and it only goes to your own Apps Script link.

## Limits

- The AI score is **evidence-based, not a detector**. It can be wrong in both directions; use it as a hint.
- The page-restyling parts depend on YouTube Music's current layout and may break when YouTube changes it.
- Auto-skip on a phone can be late with the screen off, because browsers slow down background timers.

## Updating (for the maintainer)

Raise `@version` in the changed script and the same number in `versions.json`. Devices are told about the new version by the update notice; script managers also update on their own schedule.

## License

[MIT](LICENSE).
