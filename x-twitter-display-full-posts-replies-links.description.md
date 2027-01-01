# X / Twitter - Automatically display full posts, more replies, complete links (no t.co redirects), and hide promoted tweets

- Script name: `X / Twitter - Auto show full posts, more replies, full links, and hide promoted tweets`
- Local file: `x-twitter-display-full-posts-replies-links.user.js`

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

![Before: a cut post and an opaque t.co. After: the full post and its real destination.](https://raw.githubusercontent.com/kasscrout/x-twitter-display-full-posts-replies-links/main/docs/script-demo.jpg)

Tested on Violentmonkey 2.50 (Brave, Chrome, Edge).  
X changes its DOM often: expect an update now and then.  
MIT. Parts adapted from Oppai1442 and Hzbrrbmin, both MIT.

**Source code and issues:** [github.com/kasscrout/x-twitter-display-full-posts-replies-links](https://github.com/kasscrout/x-twitter-display-full-posts-replies-links)
