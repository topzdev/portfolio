# topz.dev

Christian Lugod's portfolio. Next.js 15, React 19, Tailwind CSS 4 and GSAP, deployed on Netlify.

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

A skill is linked to a project when its name matches an entry in that project's `stack`.
The AI assistant reads these same files, so it stays in step with the page.

## Add music

Put audio files in `public/music`, named `Artist - Title.mp3`. Start a name with `01 ` to set the
order, and add `Artist - Title.jpg` beside it for cover art. Restart `bun dev` afterwards.

The music section, the hero's play button and the memoji's headphones appear once there is at
least one song. Files in `public/` can be downloaded by anyone, so only add music you have the
right to share.

## Turn on the AI chat

Copy `.env.example` to `.env.local` and set `GEMINI_API_KEY`. Set the same variable in Netlify.
Without a key, or if the provider fails, the chat answers from the site's data instead.

The rate limit in `lib/chatbot/rateLimit.ts` is kept in memory, per server instance. Set a spending
limit with the AI provider too.

## Contact form

Messages go to Netlify Forms. The form fields must match `public/__forms.html`. Sending only works
on a deployed Netlify site, not on localhost.
