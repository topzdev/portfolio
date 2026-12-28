The home page of this site opens with my desk in 3D, with a memoji of me sitting at it. Here is what it is made of and what you can do with it.

![The 3D desk on my home page: me at two monitors, a PC, a standing desk and a shelf of awards, with my name on the wall](/desk/home-day-wide.webp)

## What it is built with

The site runs on Next.js and React, and three.js draws the 3D. The desk, chair, PC, monitors and shelf are built in code.

![Code builds the furniture, a Python script sculpts the head, pictures give the screens their wallpapers, and three.js draws it all in the browser](/blog/desk-parts.svg)

Here is the same desk as lines, as plain shapes, and finished:

![The desk in three strips: only its lines, plain grey clay, and finished by day](/blog/desk-steps.jpg)

## A head made of maths

My memoji head is sculpted by a Python script. It describes the face with simple shapes, such as stretched balls and tubes, and lets them melt into each other. Then it turns the result into the small triangles that 3D graphics are made of.

The skin, hair, brows, lashes and mouth are made as separate parts. Blush and lip colour are saved in the shape itself, so the head needs no picture file. The eyes are added later, in the browser. The body is a separate model, and the head is joined to it there.

## Matching the real desk

The desk is modelled on my real one, and the scene uses real sizes. The wide monitor, for example, is built 808 mm wide and 364 mm high.

Many things on the desk carry their real names, and the PC card lists the real parts. Even the stripes on the graphics card lean the same way as on the real card.

> **Not everything is real:** the city outside the window is made up, and the laptop is still on my wish list.

## Things you can do

- **Click a thing** on the desk to read about it.
- **Choose "Stand up"** and the desk rises about 42 cm, with everything on it. My memoji stands up too.
- **Play music** from the phone or the speakers. The upright monitor and the phone show the current song.
- **Change the light strip.** Pick one colour, or let them all flow.
- **Play a game** on the big screen. There are three:

= 20 seconds | Pack my bag: catch my things, dodge the bugs
= 30 seconds | Typing game: type the lines as fast as you can
= 15 seconds | Fast hands: hit the yellow square

The screens are live: code draws the apps, games and clocks on them in your browser. Some of the apps are pretend versions, just for fun.

> **Good to know:** with music on, flowing lights pulse to a steady beat, not the song's own. YouTube gives the page no sound to measure.

## From day to night

Switch the site to the dark theme and the room turns to night. The lights really change: the sun almost goes out, the light strip glows brighter, and the monitors light up the desk. The view outside the window is painted again as a city at night.

![The same desk, with the left half by day and the right half by night](/blog/desk-day-night.jpg)

## Keeping it smooth

The home page tries not to overwork your device:

- The words and buttons come first. The 3D starts to load after the page itself has finished.
- Drawing stops when you scroll past the desk or switch to another tab.
- If your device cannot keep up, the picture gets a little less sharp.
- Shadows are only drawn again when they need to change.

Read more in [making a heavy 3D website load faster on phones](/blog/faster-3d-website-on-phones).

## When 3D is not a good idea

On the home page, a still picture of the desk shows while the 3D loads. It stays if your browser cannot draw 3D, or if you have asked your device for less motion. It comes in day and night versions, for wide and tall screens.

The things on the desk also have normal buttons for the keyboard and screen readers. With the still picture, they still open the text about each thing.

You can also [look around the desk on its own page](/setup). There you can turn it, zoom in, and switch the lights and the PC on or off. That page only works in a browser that can draw 3D.
