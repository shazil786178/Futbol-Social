# App Store listing (paste-ready)

Keywords below are hypotheses from how people search for football fan apps (live chat, predictions, a specific league). They are not measured search volumes. Check them in a keyword tool before you freeze the listing.

App id placeholder: `com.futbolsocial.app`. Confirm it before the first upload. Apple will not let you change the bundle id on that app record.

## Name (30 characters max)

`Futbol Social` (14)

## Subtitle (30 characters max)

`Live match chat & scores` (26)

Words already used, so do not repeat them in the keyword field: live, match, chat, scores, futbol, social.

## Keyword field (100 characters, comma-separated)

```
football,soccer,predictions,premier league,la liga,bundesliga,mls,fantasy,highlights,fans,fixtures
```

98 characters. No spaces after commas. Do not repeat a word that is already in the name or subtitle.

## Promotional text (170 characters, can change without a new review)

```
Tonight's match has a room. Chat while it's live, lock a score, and watch the clips. Premier League, La Liga, Bundesliga, Champions League, and MLS.
```

158 characters.

## Description (4000 characters max)

```
Futbol Social is the fan app for match night. The score, the chat, and the clips live in one place, and they matter most while the game is on.

LIVE MATCH CHAT
Open the fixture and talk with other fans for the full ninety minutes. Rooms stay tied to a real kickoff, not a general timeline.

SCORE PREDICTIONS
Lock an exact score before kickoff. Exact scores raise your Futbol IQ. The right winner with the wrong score still counts. A wrong result costs points. The leaderboard is public.

CLIPS AND FAN PHOTOS
Watch highlight clips and post your own, if you have the rights to them. Fan photos from the stands can be tagged to a player or a club.

CLUB ROOMS
Unofficial fan sections for selected clubs. Futbol Social is not affiliated with any club, league, or broadcaster.

MORE ON MATCH NIGHT
A daily question for everyone in the app, a shared one-touch pitch, a free-kick game, short football games, a Champions League fantasy squad, and an AI pundit that answers from the scores already in the app.

LEAGUES
Premier League, La Liga, Bundesliga, UEFA Champions League, MLS, and friendlies. Coverage depends on the data feeds and can lag.

INDEPENDENT
Club and competition names are factual references. Futbol Social is not endorsed by FIFA, UEFA, any club, or any league.

PRIVACY
Create an account with email. You can delete that account inside the app from Profile. The privacy policy and terms are linked in the app and on the website.

Pro, the optional paid tier on the website, is not sold inside the iOS app.
```

## Category

- Primary: Sports
- Secondary: Social Networking

## Age rating answers (hypothesis, confirm in App Store Connect)

| Question | Answer | Why |
| --- | --- | --- |
| Cartoon or fantasy violence | None | Sports games are stylized and not the focus of the rating |
| Realistic violence | None | |
| Sexual content or nudity | None | |
| Profanity or crude humor | Infrequent / Mild | Fans type their own chat. There is no profanity filter yet |
| Alcohol, tobacco, drug use | None | |
| Mature / suggestive themes | None | |
| Horror | None | |
| Gambling | None | Predictions and games award in-app points only. No cash-out, no stakes |
| Unrestricted web access | Yes | The app opens the hosted site, and news items link out to publishers |
| User-generated content | Yes | Chat, clips, photos, skits, comments |
| Messaging and chat | Yes | Match chat and club rooms |

Expect 12+ or 17+ once unrestricted web and unfiltered chat are declared. Do not tick a lower age and hope.

## Privacy nutrition label (draft)

Match this to App Store Connect. It describes the app as built today, including the website the shell loads.

| Data | Collected | Linked to identity | Used for | Tracking |
| --- | --- | --- | --- | --- |
| Email address | Yes | Yes | App functionality (account) | No |
| Name (username) | Yes | Yes | App functionality, public profile | No |
| User content (chat, photos, video, comments) | Yes | Yes | App functionality | No |
| Purchase history | Only if they subscribe on the website via Stripe | Yes | App functionality | No |
| Product interaction (predictions, follows, game scores) | Yes | Yes | App functionality | No |
| Device ID / push token | Only after they allow notifications on a native build | Yes | App functionality | No |
| Advertising data (AdSense cookies) | Yes, on the website when ads are enabled | Not sold by us; Google may use its own identifiers | Third-party advertising | Possible via Google, not first-party tracking |
| Coarse location, contacts, health, financial info beyond Stripe | No | | | |

There is no first-party analytics SDK in the app. Hosting may keep standard server logs.

Privacy policy URL to paste: `https://futbol-social.vercel.app/privacy`

## Screenshot plan

Support iPhone only for version 1 (set the Xcode target to iPhone). Then you do not owe iPad screenshots.

Required sizes if iPhone-only:

- 6.7-inch (iPhone 15/16 Pro Max class): 1290 × 2796
- 6.5-inch: 1284 × 2778

Capture these screens, in this order, from the production site on a phone or a simulator:

1. Home, logged out, with the live ticker. Caption: `The match is the feed.`
2. A live match score with the chat tab. Caption: `Talk while it's live.`
3. Predictor on an upcoming fixture. Caption: `Lock a score before kickoff.`
4. Clips reel. Caption: `Tonight's tape.`
5. Club rooms or a club room. Caption: `Your unofficial stand.`

Use the beige-on-navy UI. Do not add club crests you do not have a license for. The wordmark is enough.

App preview video is optional. A 15–30 second capture of opening a live match and sending a chat line is the one worth recording later.
