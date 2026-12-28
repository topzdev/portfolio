A 3D desk is a lot for a phone to draw. I made mine faster in two rounds. Here is what changed, what it did to the numbers, and what is still slow.

## How it was measured

These are lab numbers from a computer set up to act like a slow phone: a 390 by 844 screen, a processor slowed down 4 times and a connection of about 8 Mbps. All tests ran on the desk page on 27 December 2026. In the first round, "before" was one test run and "after" was three. The number of runs in the second round was not written down.

> **Good to know:** nothing here was tested on a real phone. The numbers also come from before later additions to the desk, such as the 3D phone's new music player and the school certificates.

## Already there before measuring

Some things were in place before the first test, so they do not explain the gains below. The text and buttons load first, over a still picture of the desk. The 3D code is downloaded only after the page has finished loading and the browser has time for it.

![Load order: text, buttons and a still picture, then the 3D code, then the lights and first drawing, then the live desk](/blog/load-order.svg)

These were there too:

- **Build in pieces.** The room is built one item at a time, with a tiny pause after each, so the page can react in between.
- **Prepare first, draw second.** The graphics card gets its instructions ready before the first picture is drawn.
- **Lower sharpness on small screens.** If the device still cannot keep up, the sharpness drops once more.
- **Smaller shadows.** On phones, the shadow pictures are half as wide and half as high.
- **Stop when nobody is looking.** Drawing stops when the desk is scrolled out of view or the browser tab is hidden.

## What the first round changed

A freeze here means a moment when the page is too busy to react to a tap.

- **Skip a slow check.** The 3D library normally checks each small graphics program for errors, and the page waits. The live site now skips that.
- **Add more pauses.** More of the big steps now let the page react in between.
- **Do less work at the start.** The feed on the 3D phone is painted only when my 3D figure first scrolls it.
- **Redraw less.** When code is typed on the 3D monitor, only the code part is painted again, not the whole screen.
- **Use a smaller city.** On small screens, the view outside the window has a quarter of the pixels. Its smallest lights look a little softer.
- **Cap the frame rate.** A 120 Hz phone screen would otherwise draw twice as often for nothing.

I also made the neck of my 3D figure quicker to prepare.

![First round, before and after: 3D ready 25.7 to 16 or 17 seconds, longest freeze 5.2 to 0.85 seconds, frames per second 35 to about 60](/blog/speed-round-one.svg)

All the freezes together went from 18.4 seconds to between 8.6 and 9.7. The download stayed at 4.1 MB.

## What the second round changed

I packed the two 3D models into a smaller format. Both kept the same number of triangles, the small shapes a 3D model is made of. I also sped up the neck work once more.

The numbers, on the same slow setup:

= 4.1 → 2.7 MB | Second round: download
= 16.4 → 14 s | Second round: time until the 3D desk is live (14.1 to 14.4 s)
= 10.3 → 8.0 s | Second round: all freezes added together

After this round, the longest single freeze was about 0.9 seconds.

> **Tip:** compare "before" and "after" inside one round only. Their starting points differ.

## Still slow

About 14 seconds on this slow test setup is still a long wait. The still picture covers it, but it is not the same as the real thing.

## A checklist for your own 3D site

This is what I do on this project, in short:

- Show words, buttons and a still picture first.
- Load the 3D after the page has finished.
- Split the heavy work into pieces, and pack the 3D models.
- Use fewer pixels on small screens.
- Stop drawing when the 3D is out of view.
- Keep the still picture for visitors who ask for less motion, or whose browser cannot draw the 3D.
- Measure before and after, with the same setup.
