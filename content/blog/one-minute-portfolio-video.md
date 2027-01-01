I wanted a short video that shows my portfolio. It ended up at exactly one minute: my 3D desk builds itself piece by piece, then the site follows. It has sound, and there is no voice. Everything it says is written on the screen.

## From a screen tour to a launch video

The first plan was plain: about 55 seconds of the site, with captions.

![Four moments from the first, plain version: the home page, About me, the stickers and music, and the PageSpeed scores](/blog/tour-early.jpg)

So I asked for something like a startup launch, with me at the 3D desk and then a pull out to the site. That draft was slow and basic. The next ask was a presentation the way Apple shows a product.

## Storyboards before rendering

I asked for drawings of each scene before the video was made, and a few options to compare: a 3D world with the site on my monitor, items dropping onto the desk one at a time, and the website rebuilding itself in 3D layers. Then I mixed the parts I liked.

![The first page of the seventh storyboard, with the desk scene and the "One developer" scene](/blog/tour-storyboard.jpg)

Storyboard 7 ran 74 seconds. I had it cut down to one minute.

![The desk filling up: the ultrawide monitor, then the PC, the phone, and the finished desk with its colours on](/blog/tour-desk.jpg)

## How it was made

I directed, and an AI agent wrote the code. There was no video editor.

- A script posed each frame and headless Chrome, a browser with no window, took a screenshot of it.
- ffmpeg, a free video tool, joined the screenshots at 30 frames a second. That is 1,800 frames for one minute.
- The music is made in code too: no samples, nothing to license. I listened to tries and picked the big cinematic one.
- One list of landing times drives both the picture and the music, so a thing lands when you hear it land.

![The closing logo drawing itself, then the name topz.dev appearing under it](/blog/tour-logo.jpg)

## What went wrong

- The tails of the letters "y" and "g" were cut off.
- Some sound peaks would have crackled.
- The animation where the website rebuilt itself was cheesy and slow, so it was replaced.
- The zoom out in the tall version cut things in half.

## Two shapes

There is a wide one for computers and a tall one for phones. The tall one is not the wide one with the sides chopped off: it zooms into the phone on the desk and uses phone screenshots. The player picks by how you are holding your screen.

## The score screen is real

The video shows PageSpeed scores, so that screen was redrawn from real results: my live home page on 30 December 2026. The scores were measured without the 3D playing. The page loads first, and the 3D comes after. The [PageSpeed post](/blog/pagespeed-100-with-a-3d-desk) has the details. The other footage of the site came from a preview version.
