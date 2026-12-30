My home page has a whole 3D room in it, and my [Me page](/me) has a map, stickers and a few hundred travel photos. I asked Google's PageSpeed Insights what it thought anyway. The home page got 100s. The Me page got close, and I will not pretend otherwise.

## The scores

I tested the live site on 30 December 2026. The home page got 100 for performance, accessibility, best practices and SEO, on both mobile and desktop.

![PageSpeed Insights for the topz.dev home page on mobile: 100 for performance, accessibility, best practices and SEO](/blog/pagespeed-home-mobile.jpg)

![PageSpeed Insights for the topz.dev home page on desktop: 100 for performance, accessibility, best practices and SEO](/blog/pagespeed-home-desktop.jpg)

The Me page scored 100 for accessibility, best practices and SEO. Performance is where it missed:

= 100 | Home page performance, mobile and desktop
= 97 | Me page performance, mobile
= 99 | Me page performance, desktop

> **Good to know:** PageSpeed does not tap or hover, and its test computer was treated as a slow device and shown a "may be slow" button instead. So the 100 on the home page is the score of the page before the 3D loads. It is not a score for the 3D.

That is also the whole trick. Nobody should pay for a 3D room before asking for it.

## A picture first, the 3D when asked

What you see first is a still picture of the desk, drawn from the 3D desk itself, with the words and buttons on top. The picture comes in several sizes and two modern formats, so a phone does not download a picture made for an ultrawide monitor.

The real 3D starts like this:

- **On a phone:** tap the picture or the button.
- **On a computer:** move the mouse over the picture, or click.

The computer half is my newest change, and it was not live yet when I ran the tests. In the tested version, a computer with a graphics card still loaded the 3D by itself.

One exception to the waiting: the 3D me in the About section still loads by himself as you scroll to him, except on slow devices.

## Slow devices get a button, not a surprise

Some devices should not be handed a 3D room without a warning. The site looks for clear signs first:

- No graphics card, so the processor would have to draw everything. The button says it may be slow.
- Data saver is on, or the connection reports itself as 3G or slower.
- Very little memory, or very few cores on a device that also reports its memory.
- The 3D stuttered badly on this device in its first seconds, on an earlier visit.

These devices wait for a press on the button itself. A browser that cannot draw the 3D at all just keeps the picture.

## The 3D is lighter too

Waiting is not enough if the page freezes once you say yes. The desk is built in small pieces so the page can react in between, and the two 3D models are packed smaller. I wrote about that in [making a heavy 3D website load faster on phones](/blog/faster-3d-website-on-phones).

## The little 3D me who is not really 3D

"Ask me" is the small me who waves from the corner, watches where you point, dances to the music and pops up at the edges of sections. He looks 3D, but most of the time nothing 3D is running for him.

His moves are drawn ahead of time from my 3D model and saved as strips of pictures, like a flip book. The browser only slides along the strip, at 11 pictures a second.

- **He waits his turn.** His first strip is fetched after the page has loaded, and the looking around and flexing come after that too.
- **Other moves arrive when needed.** The strip for a flight or a rope drop is fetched when he is about to do it.
- **The strips are small.** Each one is roughly 30 to 200 KB.
- **He can sit still.** If your device asks for less motion, the flying and antics stop.

He is not completely free. In one of my local tests, he was counted as the biggest thing on the blog page on a phone, so the score dropped because he arrives late. I made a fix after these tests. The home page scores above were measured with him on the site.

## The Me page and its photos

Lots of pictures are fine, as long as they don't all show up at once.

- **Travel photos live on Cloudinary,** an image hosting service. The page asks for a few fixed sizes, and Cloudinary picks the format and quality.
- **Photos load when you get near them.** Scroll, and they arrive just before you do.
- **The two top photos come from my own site.** They are fetched from Cloudinary while the site is built, and the first one is marked as important.
- **The map picture is part of the page on wide screens,** so it does not wait for scripts.

Not everything is on Cloudinary. Stickers and many other pictures come straight from the site. I compared a few setups in a local simulation, and moving everything to Cloudinary gained nothing on this page.

## Before and after

These are a different kind of number: Lighthouse, the tool behind PageSpeed, run on my own computer on 29 December, taking the middle of three runs. Don't compare them with the live scores above. The Me page numbers come from replaying recorded photo downloads with the same delay each time, because on my real connection they swung a lot. The home page was tested with a graphics card, while the 3D still loaded by itself.

= 88 → 99 | Home page, desktop performance
= 97 → 100 | Me page, desktop performance
= 1.21 → 0.55 s | Me page, desktop, time until the biggest picture shows

The home page on a phone already scored 100 in that test before this round.

## Why the Me page is not 100

On mobile, the biggest thing on the screen took 2.6 seconds to appear in the live test. PageSpeed also says some pictures could be smaller and could be cached for longer. That is my next homework.

Lab scores also move from run to run, and these are one test per page. PageSpeed had no data from real visitors yet.

## I have done this on older sites too

This is not only a portfolio hobby. I have worked a lot on legacy projects, older codebases that had grown slow over the years. Fixing what was wrong with how they loaded, including layout shift, helped improve their traffic.

Layout shift is when things jump around while a page loads: you go to tap one thing and another slides under your finger. Google measures it as CLS, short for Cumulative Layout Shift, and lower is better. On the live Me page, with all those pictures, it measured 0 on mobile and 0.009 on desktop.

The way I look at it, speed and SEO belong together. A visitor from a search has to get a page that shows up, holds still and can be used, or the good ranking is wasted.

## If you want to try this

- Show words, buttons and a still picture first.
- Load the 3D only when the visitor asks for it.
- Give slow devices a choice and a warning.
- Load photos as they come into view, in the sizes you actually show.
- Say which page, which device and which day your score is from.
