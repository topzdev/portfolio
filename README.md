# topz.dev

Christian Lugod's portfolio. Next.js 15, React 19, Tailwind CSS 4, deployed on Netlify.

```bash
bun install
bun dev          # http://localhost:3000
bun run build
```

## Change the content

| What | Where |
| --- | --- |
| Name, intro, bio, SEO | `lib/data/profile.ts` |
| Work and side projects | `lib/data/projects.ts` |
| Skills | `lib/data/skills.ts` |
| Jobs, education, awards | `lib/data/career.ts` |
| Hobbies and trip ideas | `lib/data/hobbies.ts` |
| Contact links, testimonials | `lib/data/socials.ts` |
| My trips, what I do now and my story on `/me` | `lib/data/me.ts` |
| Travel photos (`/me` and the desk’s phone) | `lib/data/photos.ts` |

A skill is linked to a project when its name matches an entry in that project's `stack`.
The AI assistant reads these same files, so it stays in step with the page.

## Add travel photos

They are on the map of `/me` and on the desk’s phone. The files are on Cloudinary: no photo goes in this repo.

1. Add the photo to the list in `scripts/build-photos.ts`, with a box over anything private on it: car plates, names,
   ticket codes, children’s faces.
2. Add it to its place in `lib/data/photos.ts`, with a few words that say what it shows. The first photo of a place is the
   one on the map. A new place also needs its `island`, and `lat` and `lng`: of the town or island, never of an exact spot, and nothing near home.
3. Run `bun scripts/build-photos.ts <folder of the originals>`, which writes copies without metadata to `ready/<place>` in
   that folder. Look at each new one.
4. Run `bun scripts/upload-photos.ts <folder of the originals> <file with the Cloudinary keys> <photo> ...` for the new ones.
   It puts them in `portfolio/travel/<place>` on Cloudinary and checks every address. The keys never go in this repo.
5. Run `bun scripts/check-photos.ts`.
6. A new place also needs its sticker: `public/stickers/<place>.webp`, 288 px and see-through, and the
   drawing for its passport stamp: `public/stamps/<place>.webp`, 300 × 200, see-through where there is no ink. `bun scripts/check-place-art.ts` says if one is missing.

To write on the back of a photo, give the photo or its place a `note`. Without one the back shows only the place and the date.
The trips on `/me` are made in `lib/trips.ts` from the days in the photos' names.

A photo is called `<place>-<date>-<number>`. Its address is made in `lib/photoUrl.ts`.
The map is `public/philippines.svg` and `public/south-east-asia.svg`, drawn from Natural Earth (public domain).
Its mountains and seas are `public/map-asia.webp` and `public/map-philippines.webp`: `bun scripts/build-map.ts <folder for the tiles>` draws them again from real heights.
`public/map-folds.webp` is the folded paper over it, drawn as a part of the map so it zooms along: gray is no change, darker is shade and lighter is light.
The stickers, ink drawings and other things lying on the page are in `public/scrapbook`. The cover of the passport is made from a public domain drawing on Wikimedia Commons.

## Write a blog post

Each post is one plain text file in `content/blog`:

| Post | File to open |
| --- | --- |
| How I turned my real desk into a 3D portfolio | `real-desk-3d-portfolio.md` |
| Making a heavy 3D website load faster on phones | `faster-3d-website-on-phones.md` |
| How I build with AI coding tools | `building-with-ai-coding-tools.md` |
| My desk setup | `my-desk-setup.md` |
| From freelance to full-time developer | `freelance-to-full-time.md` |

1. Open the file in Notepad (or any editor), paste your text and save.
2. Leave out the title; the page already shows it.
3. Leave a blank line between paragraphs. Start a line with `## ` for a heading or `- ` for a list
   item. `**word**` is bold and `[words](https://example.com)` is a link. For a picture, put the file
   in `public/blog` and write `![what it shows](/blog/name.jpg)` on its own line.
   A line that starts with `> ` becomes a note box. Lines such as `= 60 fps | On a phone` become big
   numbers, side by side. The contents list, reading time and next post are made for you.
4. In `lib/blog.ts`, add the day it goes out and one sentence about it to that post:
   `date: "2027-01-31", description: "…"`. Search engines and shared links use both.
5. Every post needs a cover: a 1200 x 630 JPEG named after the post, such as `public/blog/my-desk-setup.jpg`,
   and in `lib/blog.ts` a few words that say what it shows: `cover: "…"`. The list, the post and shared
   links all use it. The covers now there are drawn from the 3D desk by `bun scripts/render-covers.mjs`:
   change the camera places at the top of `scripts/render-covers.page.ts` and run it again.
   `bun scripts/render-covers.mjs share-video` draws the tall video for sharing, `public/share-video.mp4` (needs ffmpeg).
   `bun scripts/render-covers.mjs home` draws the pictures that show while the home page loads its 3D: run it again
   whenever the desk or the view looks different.
6. `bun scripts/check-blog.ts` says if a picture, a cover or its words are missing.

An empty file shows "Coming soon" and is kept out of search engines. Your text appears on the live
site after it is rebuilt and published.

## Check search engine data

After a build, `bun scripts/check-seo.ts` checks every page's title, description, address, share picture,
structured data and place in the sitemap. New pages get theirs from `pageMeta` in `lib/seo.ts`.

## The Share buttons

`lib/share.ts` decides what a Share button does: phones share `public/share-video.mp4` and the link, or only the
link, and computers get a small menu. After a change, run `bun scripts/check-share.ts`.

## Add music

Put audio files in `public/music`, named `Artist - Title.mp3`. Start a name with `01 ` to set the
order, and add `Artist - Title.jpg` beside it for cover art. Restart `bun dev` afterwards.

The music section appears once there is at least one song. Files in `public/` can be downloaded by
anyone, so only add music you have the right to share.

## The chat

Common questions have ready answers that cost nothing. The answers are in `lib/chatbot/answers.ts` and the
questions that reach them in `lib/chatbot/ready.ts`. A question is only matched when every word of it is
known there, so an unusual one is passed on and not answered wrongly. After a change, run
`bun scripts/check-chat.ts`.

For the other questions, copy `.env.example` to `.env.local` and set `GEMINI_API_KEY`. Set the same variable
in Netlify. Without a key, or if the provider fails, the chat answers from the site's data instead.

To turn the paid AI off completely, set `CHAT_AI=off` (in Netlify too, then deploy again).

The rate limit in `lib/chatbot/rateLimit.ts` is kept in memory, per server instance. Set a spending
limit with the AI provider too.

## Contact form

Messages go to Netlify Forms. The form fields must match `public/__forms.html`. Sending only works
on a deployed Netlify site, not on localhost.
