# Bug, speed and phone findings (revamp-2027, 2026-12-27)

Tested on a production build in headless Chrome: 320/390/430 portrait, 667x375, 844x390, 768x1024, 1024x768, 1280x720, 1920x1080, light, dark, reduced motion, WebGL off. `tsc` and the three check scripts pass; lint has 2 warnings.

Baseline on a phone-like setup (390x844, CPU 4x slower, about 8 Mbps): /draft first paint 1.0 s, 3D live after 25.7 s, 43 long tasks adding to 18.4 s, longest 5.2 s, 4.1 MB. / first paint 0.7 s, 247 KB.

No overflow sideways, console errors, failed requests or zoom-on-focus inputs on any page.

"seen" = reproduced by the main thread. "review" = found by reading code; reproduce or confirm in the code before fixing.

## Result (2026-12-27): all four batches are fixed and committed locally

The lists below are the findings as first written. Status after the first round (round two is below):

- **Fixed and re-tested:** A1, A2, A5; B1, B2, B4, B5, B7 (Close, Back, Put it back), B8 (tap, click, keys); C1, C3, C4; D1, D3, D5 (menu and chat sideways), D6 (no duplicate), D7, D8 (bad JSON), D10, D12.
- **Fixed, not specifically tested:** A3, A4 (only the code editor redraw was looked at), A6; B8 focus ring, B9; C2; D4, D6 (scrolling up while a reply types), D8 (forwarded header), D9, D11.
- **Only confirmable after a deploy:** D2 (Netlify reading the honeypot and the form).
- **Improved, not finished:** B3 (at 320x640 a card can overlap a game pad or show only part of the video), B6 (music still pauses when the video is out of sight).
- **Found later and fixed:** /draft/setup froze for about 4.7 s on its first draw (now about 1 s); its buttons wrapped over the desk on sideways phones.

Speed, same phone-like setup:

| /draft | Before (one run) | After (three runs) |
|---|---|---|
| 3D live | 25.7 s | 15.9 to 17.2 s |
| Long tasks, total | 18.4 s | 8.6 to 9.7 s |
| Longest task | 5.2 s | about 0.85 s |
| Frames per second | 35 | 59 to 60 |
| Download | 4.1 MB | 4.1 MB |

/draft/setup after (three runs): buttons ready in 10.7 to 12.2 s, longest task 1.0 to 1.2 s, 53 to 58 fps, 1.4 MB.

Not tested on a real phone. Still slow on a slow phone: 16 s before the 3D desk is live (a still picture shows meanwhile).

## Round two (2026-12-27)

- **Speed, /draft, same phone-like setup:** download 4.1 MB to 2.7 MB (both 3D models packed, lossless, scripts/pack-models.mjs); 3D live 16.4 s to 14.1-14.4 s; long tasks 10.3 s to 8.0 s; longest about 0.9 s. A still picture shows meanwhile.
- **Fixed and re-tested:** headset stayed on the avatar after speaker music; opening the song list resumed paused music; chat reply lost on reload; next card opened scrolled; focus lost on "Put on my headset"; /draft/setup not re-framed on rotation; the second music controls section no longer shows while the desk has the player; on very short phones the player is one row (no disc or seek bar), giving the card about 48 px more.
- **Fixed, not specifically tested:** dragging a slider also turned the camera; aria-pressed on the setup page's lights and PC buttons.
- **Still true, left on purpose:** the whole 200x200 video does not fit on the smallest phones, with or without a game: about 140-150 px shows at 320x568 and 667x375, about 170 px at 320x640 (the card scrolls to the rest). A video and a game cannot both fit there. Music pauses when the video is out of sight (YouTube's rule). The card close button can cover a corner of game pad 9 while scrolled.
- **Old files:** the unused 3D-me files moved to archive/old-3d/ (not built or served).
- **PC figures:** on the owner's instruction (2026-12-27) the first set, the Daredevil, Moon Knight, Loki, Iron Man and "??" film-character figures (minifigs.ts), is back with its names and cards. Our own five stay in pctop.ts, unused.

## Batch A: 3D speed and 3D bugs
Files: components/draft/setup/*.ts, createPortrait.ts, DeskScene.tsx

1. seen: /draft startup blocks the phone for 18 s, in tasks up to 5 s.
   - buildMe.ts:121-143 neck weighting (about 0.5-0.7 s on a PC): write head bone weight 1 and `continue` when `rigid === 1`; for the rest copy joint data into typed arrays once and loop plainly. Output must match the old arrays.
   - three.js shader error check (about 1.1 s on a PC): `renderer.debug.checkShaderErrors = false` in production for home.ts:240, createPortrait.ts:16, scene.ts:22. Check nothing renders before `ready()` (compileAsync) resolves, including `resize()`.
   - Yield between the big createHome build stages.
   - Small screens: half-size window canvas (window.ts 2048x1536), paint the 484x3072 phone feed only when needed (home.ts:173,281).
2. seen: /draft/setup wall name is garbled: `sign.stack()` is only called by home.ts, so the two words sit on top of each other.
3. review: scene.ts:49 allows pixel ratio 2 everywhere; lower on small screens. createPortrait.ts:77 also.
4. review: home.ts:655 laptop lid asks for a new shadow map for nothing; DeskScene has no frame cap (120 Hz phones render twice as often); typing repaints the 1600x670 monitor canvas about 3 times a second.
5. review: after a lost WebGL context is restored the lighting is wrong; keep the still picture instead.
6. review: sun/lamp shadow maps and the skeleton are not disposed (light.ts:69, furnish.ts:87-96).

## Batch B: draft desk layout and accessibility
Files: components/draft/Desk.tsx, DeskGame.tsx, SongPlayer.tsx, draft.module.css

1. seen: intro card covers the ask box around 1024x768 and 1200x760 ("Steal this desk" hidden).
2. seen: sideways phones: "My window / My shelf / Stand up" buttons lie over the name.
3. review: tall cards push the button rows under the header or off screen on sideways and small phones.
4. review: a game's start can be out of view on phones (DeskGame.tsx:79,141).
5. review: YouTube player is hidden (draft.module.css `.songVideo`), YouTube requires it visible. Show it: remove opacity 0 / pointer-events none / aria-hidden / iframe tabIndex -1; 64rem and wider top right; narrower 200x200 in the flow, hiding the intro while music is on. Never move the iframe in the DOM. Nothing may cover it.
6. review: music pauses after about 180 px of scroll (SongPlayer.tsx:139-146 watches the video box). Recheck after 5.
7. review: focus falls to the page body after Back / Close / Escape (Desk.tsx:376,403,424,492; DeskGame.tsx:40).
8. review: Fast hands pads: focus ring invisible on desktop (draft.module.css:1196); click-only activation ignored (DeskGame.tsx:144).
9. review: tabbing to hidden controls on desktop pushes content off screen; Escape closes chat and card together (Desk.tsx:316-329); Ko-fi button contrast 2.3:1.

## Batch C: /draft/setup page
Files: components/draft/setup/SetupView.tsx, setup.module.css

1. seen: header is dark on dark in the light theme.
2. review: canvas 100dvh with `touch-action: none` leaves no way to scroll the page on a phone (80dvh below 48rem).
3. review: toggle buttons can be pressed while loading (SetupView.tsx:53-54).
4. seen: without WebGL the message shows but the error is thrown uncaught and the view buttons stay.

## Batch D: main site
Files: app/ (not app/draft), components outside components/draft, lib/

1. review: upload hint says 10 MB, Netlify allows less (lib/data/socials.ts:25, ContactSection.tsx:71); check Netlify's limit, fix hint and validate.
2. review: honeypot field missing from public/__forms.html.
3. review: tapping a skill shows the result off screen on phones (SkillsSection.tsx:36,59).
4. review: WorkSection.tsx:61 items need scroll-mt-20.
5. seen (chat) / review: sideways phones: /chat message area about 45 px (app/chat/page.tsx:16), mobile menu cannot scroll (Header.tsx:79), chat panel too tall (ChatWidget.tsx:63).
6. review: a failed chat send duplicates the question (PortfolioChat.tsx:113,130); cannot scroll up while the reply types (:74).
7. review: unguarded localStorage can crash the page (ThemeProvider.tsx:32,51; lib/chat/storage.ts:59).
8. review: chat rate limit can be dodged with x-forwarded-for (prefer x-nf-client-connection-ip); bad JSON returns 500 (lib/chatbot/rateLimit.ts:56, app/api/chat/route.ts:31).
9. review: focus lost when closing a chat opened from the hero (ChatWidget.tsx:28).
10. review: Portrait3D downloads 3.5 MB on phones (keep the still on Save-Data or a touch screen).
11. review: GitHub graph placeholder can mismatch on hydration.
12. seen: "topz.dev" (69x28) and "Visit" (a work project link) (152x27) are small tap targets.

## Not fixed here
- Waiting on the owner: work screenshots, affiliate links, daytime window photo, rights for Clawd, the Marvel character figures, app logos (now including the glowing Apple logo on the laptop lid) and wallpapers.
- public/netlify-form.html is a stale copy, not deleted.
- Not tested on a real phone.
