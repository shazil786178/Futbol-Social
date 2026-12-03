# Google Play listing (paste-ready)

Keywords are hypotheses about search intent, not measured volumes. Validate them before you rely on them. Play has no separate 100-character keyword field. The title, short description, and the first lines of the full description do that work.

Package name placeholder: `com.futbolsocial.app`. It is permanent once the app is created.

## App name (30 characters max)

`Futbol Social` (14)

If you want the search phrase in the title, the alternative is `Futbol Social: Match Chat` (25). Use one, not both, and keep the iOS name aligned so the brand matches.

## Short description (80 characters max)

```
Live football chat, score predictions, and fan clips while the match is on.
```

73 characters.

## Full description (4000 characters max)

Use the same body as `APP_STORE.md`. Play shows the first few lines above the fold, so leave the opening paragraph as it is: live chat, predictions, and clips.

## Category

- Application type: App
- Category: Sports
- Tags if offered: Sports, Social

## Ads and content rating

- Contains ads: Yes, when AdSense is enabled on the website. If you ship a build with ads off, you can answer No and change it later.
- In-app purchases: No for the native shell. Pro is Stripe on the website and the upgrade button is hidden when the app's user agent contains `FutbolSocialApp`.
- Content rating questionnaire (IARC), answer from the product as built:
  - Violence: none, or mild for stylized football games if the questionnaire asks about sports
  - Sexual content: none
  - Language: users can type chat; no filter. Choose the option for user-generated language, not "no language"
  - Controlled substance: none
  - Gambling: no. Points and fantasy are not redeemable for money
  - User-generated content: yes, with in-app report and block
  - Shares location: no

That path usually lands at PEGI 12 / Teen. Do not claim Everyone if chat is open.

## Data safety form (draft)

| Data | Collected | Shared | Optional | Purpose |
| --- | --- | --- | --- | --- |
| Email | Yes | With Supabase (processor) | Required for an account | Account management |
| Username | Yes | Shown publicly on the service | Required | App functionality |
| Photos and videos the user uploads | Yes | Displayed to other users | Optional | App functionality |
| App interactions (predictions, follows, messages) | Yes | Messages are public in the room | Caused by using the feature | App functionality |
| Purchase history | Only for website Pro via Stripe | Stripe is the payment processor | Optional, and not offered inside the Android app | Account management |
| Device push token | Yes, if they accept notifications | No, stored in our database | Optional | App functionality |
| Approximate location, contacts, SMS, health | No | | | |
| Analytics SDK | No first-party SDK | | | |
| Advertising ID | Possible through Google AdSense on pages that show ads | Google | | Advertising |

Declare "Data is encrypted in transit" (HTTPS). Declare that users can request deletion: Profile → Delete account. That calls Supabase to delete the auth user, and related rows are removed by foreign keys.

Privacy policy URL: `https://futbol-social.vercel.app/privacy`

## Screenshot plan

Phone screenshots, at least 2, at most 8. Use 9:16.

- Minimum: 1080 × 1920
- Preferred for current phones: 1080 × 2400 or 1440 × 3120

Feature graphic (required): 1024 × 500. Dark navy background, the word Futbol Social, one line: "The match is the feed." No unlicensed club marks.

Screens, same order as iOS:

1. Home ticker. Caption: `The match is the feed.`
2. Live match chat. Caption: `Talk while it's live.`
3. Predictor. Caption: `Lock a score before kickoff.`
4. Clips. Caption: `Tonight's tape.`
5. Club room. Caption: `Your unofficial stand.`

A short YouTube link can be added later. It is not required for the first internal test.
