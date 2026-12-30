My portfolio and I have both been through some things. It started as a page with a button. It now has a desk, a PC that turns on and a tiny me who drinks my coffee. Here is how we got here, including all the times it went wrong.

## Before: a short history of me on the internet

The first commit is from November 2019, and I redesigned the site in May 2020. That era had enormous letters saying "Fullstack Developer", a blue "Hire me" button and a photo of me in a blazer, looking like I had just invented the internet. The blazer is further down, for the record.

In 2026 I rebuilt it: cleaner, with a dark mode, and with a memoji doing the job of the photo. This is that version:

![The 2026 home page: a small memoji behind a laptop, the words Hello World and a Hire me button, on a mostly empty page](/blog/site-2026.jpg)

Very calm. Very tidy. So much empty space that you could park a car in it.

## Then and now: the face

First, "me" was an actual photo of me, blazer and all. Last version, "me" was a memoji hiding behind a laptop. Great eyebrows. No mouth that anyone could prove. No legs at all.

![Three versions of me: a photo in glasses and a tan blazer, then my memoji peeking over a laptop, then the 3D me with a moustache and beard in front of my desk](https://res.cloudinary.com/topzdev/image/upload/f_auto,q_auto/v1798593776/portfolio/blog/first-then-now)

Now there is a whole person: mouth, moustache, legs, opinions about monitor arms. Time passed, and apparently I spent it growing facial hair.

And here is what grew behind him:

![The 3D desk, with the left half by day and the right half by night](/blog/desk-day-night.jpg)

## It started with window shopping

I asked for a list of notable developer portfolios, then the famous ones of 2026. The first lists came from the Awwwards award pages, and nobody had actually opened the sites yet. A bold way to do research.

Then I asked for the big one: a full revamp, the latest technology, AI, and a 3D version of my icon that people can poke. "Let's see the plan first," I said, like a responsible adult.

## The plan, which lasted a while

A planning thread studied the portfolios, opened most of the ones it picked and suggested what to borrow. An unpublished draft with a new layout, music player and AI chat already existed, so we built on top of it.

The plan came with multiple-choice questions, which is the only exam I have ever enjoyed:

- **Direction:** a 3D me at a desk as a guide. I took the recommended answer.
- **How much of me:** waist-up was recommended. I picked full body. You never know when you will need your knees.
- **Where to start:** just the design of the first pages.

Partway through I asked for the 3D straight away. So much for phases.

## The desk

**What I asked for:** my real desktop, with me working at it, a PC that turns on, its specs on click, plus coffee, phone and mouse. A small request.

**What came out first:** a flat drawing of a desk.

**What I didn't like:** flat. I wanted 3D, and I wanted to look at it first.

**How it changed:** rough blocks first, to get things in the right places. Then a small swarm of helpers split up the objects and matched real product sizes. Later the desk took over the home page, like desks do.

## My face, a saga

**What I asked for:** a 3D me, based on the memoji.

**What came out first:** a waist-up figure. The agent's own checks spotted hair like sausages and holes in the neck. Not my best look.

**What I didn't like:** it looked weird. Then the chin was too big. Then the chin was skewed. Then the skin was too dark. Eventually I asked to remodel the face from scratch, and the agent admitted it had been tweaking a realistic head instead of building the memoji.

**How it changed:** it measured the memoji and sculpted again. The neck and chin still wanted a few more meetings. The body had feet in the wrong place, got restarted from a free base model, and came back so buff that I asked for less. Never thought I would type that.

## Hair

**What I asked for:** a better back of the head.

**What came out first:** curls. The agent's own review said they looked like worms. I cannot improve on that review.

**What I didn't like:** first the head was flat, then the hair was far too curly.

**How it changed:** a rounder skull, then straight hair. I drew red lines on a picture to show that the front and back are, in fact, the same head.

## The monitor arms

**What I asked for:** my two monitors on their arms.

**What came out first:** one post holding both. I said it was wrong.

**What happened next:** separate arms that looked too thin. After a rebuild, a speaker hid behind a monitor, an arm base merged with the speaker and the light strip floated somewhere philosophical.

**How it changed:** arms rebuilt from the real products' sizes, a thicker table top like the real one, the speaker moved, the strip running along the arm. And one last nudge of the base to the left, because of course.

![Four features, each with the first try and what it became: arms, hair, walk and wave](/blog/revamp-first-tries.svg)

## The walk

**What I asked for:** a character who peeks in at each section and walks into About me.

**What came out first:** he walked in from the right and stood there. Technically correct.

**What came next:** I asked for his whole body while walking. He got legs, which were then erased on arrival.

**What I didn't like:** the walk was weird, and legs should not evaporate.

**How it changed:** he was standing with bent knees and walking on top of that, so he crouched his way across the page. Now he walks side-on with straight legs, turns to face you, and only hides behind the edge of the section.

## The wave

**What I asked for:** livelier scenes, and a character who opens the chat.

**What came out first:** a wave that was just raising a hand. Over and over. Like a student nobody calls on.

**How it changed:** the loop was repeating the part where the arm goes up and down. Now the arm goes up once, the open hand swings three times, then rests. A later check found scrolling could cut the greeting off, which is rude, so that got fixed too.

## Smaller rounds, rapid fire

- **Two looks:** calm and bold, with a switch. I did not like bold. Bold is gone.
- **Loading picture:** one picture stretched over every screen, so it looked like a potato. Now it is drawn for different shapes and sizes.
- **Footer:** my character lifts the page to show my GitHub contributions. I asked for the squares to be "a little bit opaque", got more solid ones, and had to admit I meant the opposite.
- **Logo:** a t with a square dot, then a t with a > and the dot, then the same with a less skinny arrow.
- **Contact section:** his hand was holding on to nothing. Now he does pull-ups, with crossed legs.
- **Flex:** better pose, then more poses, then smaller biceps. Again with the biceps.
- **Full-screen look around:** a check found 17 of 184 views left the camera outside the room, admiring the void. Fixed.
- **Music player:** moved onto the phone and second monitor. A review found the song list nearly vanished on short laptops.
- **Speed:** on a simulated slow phone, the 3D desk went from 25.7 seconds to about 14. Better, still slow. More in [making a heavy 3D website load faster on phones](/blog/faster-3d-website-on-phones).

## How the work actually runs

I mostly talk to one thread, which I call the brain. It takes my messages, turns decisions into numbered forms and hands each job to a separate AI thread. Those often split the work between subagents, smaller helpers working in parallel. I am basically a manager now. Nobody warned me.

![How a change travels: me, the brain thread, one thread per job, subagents, checks, a merge, and a local preview that I test](/blog/revamp-workflow.svg)

The model depends on the job. Claude Opus did most of the design and 3D, Claude Sonnet most contained changes, and Claude Haiku small text edits. Codex made the logo, and Grok helped with some jobs.

It was not always tidy. Parallel jobs had to be merged in the right order, and once a rebuild with unfinished work took my local preview down for a few minutes.

## Every update, same dance

- Each job usually saves its work on its own branch.
- It runs checks: types, lint, a build, small test scripts and screenshots at several sizes.
- The brain merges it and rebuilds a preview that only runs on my computer.
- I look at it and say "hmm". That starts the next round.

Nothing from this loop goes live until I say so.

> **Moral of the story:** checks catch plenty, but they have no taste. That part is still my job. And my portfolio, like my hair, is apparently never finished.
