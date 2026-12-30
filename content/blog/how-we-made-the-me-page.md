My portfolio had a desk, a PC and a tiny me. It didn't have the part where I close the laptop and go outside. So we made [/me](/me): a map of my trips, a scrapbook you can drag around, and more stickers than any adult should own.

I mixed a few things to get there: a mock-up of what I had in my head, the stickers and polaroid look of a photo booth print of my girlfriend and me, drag and drop, and some ideas from a friend's portfolio. "We" is me and my AI coding tools: Claude did the planning and the building, and Codex painted.

## It started as a map

**What I asked for:** a page called "me" with a map, like the one in the photos app. Click a place, see my photos from there. Based on my Instagram highlights and posts. "Take your time", I said. It was on the site that same night.

**What came out first:** a drawn map of the Philippines with a pin for every place, a grid of photos behind each pin, and a viewer you can swipe through.

**What broke:** pinching and dragging stopped after one step on a phone, because the browser takes your finger away the moment the map takes over. A very rude browser.

## Getting my photos out of Instagram

It had begun a bit earlier, with the phone on my [3D desk](/blog/real-desk-3d-portfolio), which needed a photo gallery. Instagram only shows highlights to someone who is logged in, so I logged in myself, in a browser I shared with Claude. It listed my highlights, I picked 15 photos, and my posts made it 22.

For the map, 22 was not enough. With me still logged in, Claude collected all 80 travel photos in my nine highlights, at full size. The highlight titles already said where each one was. For the posts without a place, I typed it.

It was not smooth. The downloaded files had random names, so each one had to be matched by its fingerprint. The browser only kept the last 20 downloads. Closing the tab threw the rest away, so it got to do the whole thing again. Character building.

Then I said: you haven't got all of them, go through my archive too.

= 2,413 | Archived stories on the list
= 228 | New photos put in front of me to pick
= 315 | Photos on the page in the end

It read the list slowly, from my own session, ready to stop the first time Instagram said no. More than half were videos, but a lot of "videos" that were exactly 15 or 20 seconds were really photos with music on top, so it took their pictures too. Helpers sorted them in parallel into numbered sheets, grouped by place, with red warnings on anything private. My answer to 228 photos was "Put all". My posts had more in them too: the site had only been using the first picture of each.

Before anything went online, helpers looked at every travel photo at full size and blurred plates, names, phone numbers, ticket codes and children's faces. Then a fresh set of helpers looked again. All location data was removed. The photos live on Cloudinary, one folder per place.

## Then it had to be a scrapbook

**What I asked for:** "Make the whole Me page drag and drop, like a scrapbook, be creative."

**What came out first:** papers you can drag, a pile of photos per trip, passport stamps, a replay of my trips, photos that flip to show a note on the back, and stickers for visitors. The notes only say what the photos and dates show, so it could not invent a heartwarming story about a buko pie.

**What I didn't like:** the things were all in separate rooms. I wanted one spot: a big map in the middle with everything around it, the map itself looking like paper.

## The mock-up

So I stopped describing and showed it. One picture: a headline with two taped polaroids, a boarding pass strip, a folded vintage map with pinned photos, a passport, and a board about the rest of me.

![My mock-up: a navy hero saying Life beyond the keyboard with two taped polaroids, a folded old map of South East Asia with pinned photos and a passport, and a board of notes](https://res.cloudinary.com/topzdev/image/upload/f_auto,q_auto/v1798592189/portfolio/blog/me-page/mock-up)

"It's just a reference you can adjust, but I want that look."

And the look of the taped photos and stickers has a source you won't find on Dribbble. It's this:

![A photo booth print with four pictures of my girlfriend and me, on a polka dot board with stickers of an egg carton, a cap, a comb and an angel around it](https://res.cloudinary.com/topzdev/image/upload/f_auto,q_auto/v1798591720/portfolio/blog/me-page/photo-booth)

The print itself is now stuck on the page. Obviously.

## Being very specific about paper

What followed was me being picky in instalments:

- Use the real Philippine passport. Make the boarding pass look like a classic Philippine Airlines one, logo included.
- Make the map look folded and used. Then: a little less folded.
- Hide "South China Sea", show the West Philippine Sea.
- Don't just put pins, pin the photos.
- Swap the glasses for manlier ones: aviators.
- Put travel things on it at their real sizes, and spread them out, not all at the bottom.
- I lift, so add my cartoon self deadlifting, squatting and benching, with my numbers.

![The finished top of the Me page on a computer: the headline, two taped polaroids and the edge of the map](https://res.cloudinary.com/topzdev/image/upload/f_auto,q_auto/v1798593639/portfolio/blog/me-page/top-2)

![The map with the boarding pass and passport clipped to it, photos pinned on places and travel stickers around](https://res.cloudinary.com/topzdev/image/upload/f_auto,q_auto/v1798593640/portfolio/blog/me-page/map-2)

"Play my trips" sends the camera to every stop in order, by motorcycle or by plane, and the folds in the paper zoom along.

## Stickers, or: hiring a second AI

My first stickers were small drawings made in code. They were fine, the way hospital food is fine. I asked for proper stickers for each place, showed some I liked, and said Claude could ask Codex to generate them.

So Claude became the art director. It looked up what each place is known for, then handed the painting to two Codex agents, 14 places each, with the same brief word for word:

> "A die-cut travel souvenir sticker. Hand-painted watercolor and ink illustration, rich natural colors, fine dark ink outlines, soft light, compact composition that reads at 100 pixels."

The rules in that brief did the heavy lifting:

- Use the image generation tool. No drawing it in code, and if you don't have the tool, stop.
- The place name is the only word, spelled exactly as given.
- Original art: don't copy an existing sticker or artist, no logos, brands or flags, no real person anyone could recognize.
- Don't touch the website. Put the files in one folder and report back.
- Check every picture yourself, then make one sheet and see if they look like one set.

![The 28 place stickers of my Me page, one for each place I have photos from](/blog/me-page-places.jpg)

While Codex painted a tarsier, a durian and a giant Christmas lantern, Claude changed the page to one sticker per place. Codex came back with see-through pictures, contact sheets and two honest doubts: the Baguio lion was a bit stylised, and it wasn't sure about the house for Cavite.

The passport stamps went the same way: two Codex helpers drew 28 landmarks in one ink. The place names and dates on them are real text, not painted.

![Passport stamps of the places, each a landmark drawn in one color of ink](/blog/me-page-stamps.jpg)

## The rest of me

The map is the only thing as wide as the screen. Under it is a board: what I'm doing now, where I'm going next, hobbies, my story, a Walkman that plays my favourites, and my GOATs. Everything can be dragged, and on a phone you press and hold first, so scrolling still works.

![The board under the map: sticky notes, photos, lifting records, the story timeline and stickers](https://res.cloudinary.com/topzdev/image/upload/f_auto,q_auto/v1798593641/portfolio/blog/me-page/board-2)

The layout got its final shape the low-tech way: I dragged things where I wanted them, sent screenshots, and said "like this".

## The part where it got slow

A page made of paper, stickers and 315 photos was never going to be light. At one point, in the phone speed tests, the page stayed frozen about six times longer while loading. The culprit was not the photos. It was the pretty dotted background and the soft fold lines, both drawn by the browser. A tiny repeated picture and plain lines did the same job.

![The Me page on a phone](https://res.cloudinary.com/topzdev/image/upload/f_auto,q_auto/v1798593642/portfolio/blog/me-page/phone-2)

Photos now load only when they come into view, and in the last checks on my computer /me scored 100 on phone and desktop. A computer is kinder than a real phone, so don't frame that number.

I asked for the page in the morning and said "publish it" that night.

> **Moral of the story:** describe it as long as you like, then draw it. One rough mock-up said more than all my paragraphs.
