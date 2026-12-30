# Community inbox on Cloudflare (free)

Two faces on one address:

- `https://YOUR-WORKER.workers.dev/` is **view only**. Anyone can see the accepted list and the evidence.
- `https://YOUR-WORKER.workers.dev/admin` is the **admin page**. It needs your admin key, which only you know.

Scripts send reports to the same address and download the accepted list from `/?export=1`.

## One-time setup (about 10 minutes, no card needed)

1. Make a free account at https://dash.cloudflare.com
2. **Storage and databases > D1 > Create database**, name it `izu-community`.
3. Open the database, **Console**, paste the whole of `schema.sql`, run it.
4. **Workers and Pages > Create > Worker** (Hello World), name it `izu-community`, deploy, then **Edit code**. Replace everything with `worker.js`, deploy.
5. Worker **Settings > Bindings > Add > D1 database**: variable name `DB`, pick `izu-community`.
6. Worker **Settings > Variables and secrets > Add**:
   - `ADMIN_KEY` (type Secret): a long random phrase. This is your admin password.
   - `SALT` (type Secret): any other random text (used to hash visitor addresses, so they are never stored in the clear).
7. Open the worker address. You should see the empty public page. `/admin` asks for the key.

Then send the worker address to the script owner to switch on sharing in the helper.

## Rules (same as before)

- Human: accepted automatically at 5 different devices.
- AI: automatic at 2 devices when the source is a YouTube label or the artist's own disclosure, otherwise it waits for 3 devices and your review.
- Both types reported for one channel: conflict, waits for your review.
- In the admin page: approve, reject, clear, or delete all reports of a channel.
- Limits: 40 reports per device per day, 80 per address per day, 5000 overall; wrong admin keys lock that address out for the day after 10 tries.
