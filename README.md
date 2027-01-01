# X / Twitter - Automatically display full posts, more replies, complete links (no t.co redirects), and hide promoted tweets

**Automatically expands tweets and replies while blocking promoted messages for comfortable reading.**

## What it does

- **Show full posts**: Auto "Show more" on the timeline: no more truncated tweets.
- **Show more replies**: Auto "Show more replies" and "Show probable spam".
- **Display real links**: No more redirects to t.co, real links are displayed in full.
- **Hide promoted tweets**: Promoted posts hidden in feeds and conversations.
- **Block Metrics**: Blocks X's metric requests (client events, impressions, engagement) sent through fetch, XHR and sendBeacon.
- **Debug mode**: Shows the script in action in real time in the F12 browser console.

Each feature has its own Violentmonkey menu entry.

No private API, no third-party server, no data collection. When a t.co link is still unresolved after the React data is read, the script re-reads the current page from the same origin, with your session.

![Before/after: a truncated t.co link replaced by its real destination](https://github.com/user-attachments/assets/2dc2648e-8dea-4bb9-bbcc-5fecf2dd0c8e)

*Before: the label is truncated and the link goes through t.co. After: the real URL is shown.*

## Install

- Greasy Fork: [install from Greasy Fork](https://greasyfork.org/scripts/609453-x-twitter-auto-show-full-posts-more-replies-full-links-and-hide-promoted-tweets).
- Manual: install [Violentmonkey](https://violentmonkey.github.io/) or [Tampermonkey](https://www.tampermonkey.net/), then open `x-twitter-display-full-posts-replies-links.user.js`.

## Compatibility

Tested with [Violentmonkey](https://violentmonkey.github.io/) 2.50 on Chromium browsers (Brave, Chrome, Edge). X ships A/B variants and changes its DOM regularly: expect occasional updates.

## Repository layout

| File | Purpose |
|---|---|
| `x-twitter-display-full-posts-replies-links.user.js` | The script; source of truth |
| `x-twitter-display-full-posts-replies-links.description.md` | Listing text for the Greasy Fork page |
| `docs/greasyfork-description.md` | Long description synced as the Greasy Fork additional info |
| `LICENSE` | MIT license |
| `THIRD-PARTY-NOTICES.md` | MIT notices for the adapted parts |
| `docs/script-demo.jpg` | Source of the demo image (the README embeds GitHub's hosted copy) |

## Release process

1. Bump `@version` and `@lastUpdate` in the script.
2. Commit, tag `vX.Y.Z`, publish a GitHub release.
3. Greasy Fork reads the raw file on each push and updates the published script.

Greasy Fork sync requires a public raw URL; a private repository cannot be read by GF.

## License

MIT. Parts adapted from ["X.com Heavy JS Optimizer+"](https://greasyfork.org/scripts/553367-x-com-heavy-js-optimizer) by Oppai1442 and ["X/Twitter Clean-up & Wide Layout Display"](https://greasyfork.org/scripts/545419-x-twitter-clean-up-wide-layout-display) by Hzbrrbmin, both MIT-licensed. See `THIRD-PARTY-NOTICES.md`.
