# X / Twitter - Automatically display full posts, all replies, complete links (no t.co redirects), and hide promoted tweets

- Script name: `X / Twitter - Auto show full posts, more replies, full links, and hide promoted tweets`
- Local file: `x-twitter-display-full-posts-replies-links.user.js`

**Automatically expands tweets and replies while blocking promoted messages for comfortable reading.**

## What it does

- **Show full posts**: Auto "Show more" on the timeline: no more truncated tweets.
- **Show more replies**: Auto "Show more replies" and "Show probable spam".
- **Display real links**: No more redirects to t.co, real links are displayed in full.
- **Hide promoted tweets**: Auto-hide "Ad" posts.
- **Block Metrics**: Stops the tracking about your views, impressions and engagement.
- **Debug mode**: Logs the play-by-play in the F12 browser Console.

Each feature has its own Violentmonkey menu entry.

No request from the script, no private API, no data collection.

![Before: a cut post and an opaque t.co. After: the full post and its real destination.](https://raw.githubusercontent.com/kasscrout/x-twitter-display-full-posts-replies-links/main/docs/script-demo.jpg)

Tested on Violentmonkey 2.50 (Brave, Chrome, Edge).  
X changes its DOM often: expect an update now and then.  
MIT. Parts adapted from Oppai1442 and Hzbrrbmin, both MIT.

**Source code and issues:** [github.com/kasscrout/x-twitter-display-full-posts-replies-links](https://github.com/kasscrout/x-twitter-display-full-posts-replies-links)
