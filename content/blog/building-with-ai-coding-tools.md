I work with AI in two ways: inside the products I build, and as a tool while I write code.

## This site

I build this website with AI too. Its history shows it: many of the saved changes name Claude as co-author.

## Checking the work

Code still has to be checked, whoever typed it. The project has:

- A type check and a lint check. Both read the code and point out likely mistakes without opening the site.
- Small scripts that test things like the games, the voice orders to the Echo on the desk and the search engine data.
- A written list of bugs, speed problems and phone problems.

![The loop: write, run the checks, try it at phone and desktop sizes, note what is wrong, fix it, and check again](/blog/ai-loop.svg)

## What the small scripts test

Each script checks a set of simple rules, and stops with an error if one is broken. For example:

- **Voice orders:** "set lights to read" has to turn the lights red, because a browser can mishear the word. "Order me a pizza" has to do nothing.
- **Packing game:** a caught item scores once. A bug costs a point, but the score never goes below zero.
- **Typing game:** backspace works, and a wrong last letter does not count as right.
- **Search engine data:** every page needs one title and one main heading.
- **Blog:** every picture in a post must exist, and must have words that say what it shows.

> **Good to know:** No AI model decides what a voice order means. The code looks for keywords in the sentence the browser heard.

## Seen or only suspected

The bug list from December 2026 gives each problem a label:

- **Seen** means the problem was made to happen again.
- **Review** means it was found by reading the code. The list says to reproduce it, or confirm it in the code, before fixing it.

= 31 | Items on the December 2026 list, as first written
= 7 | Marked only "seen"
= 23 | Marked only "review"

The one left over has both labels. So most of the list started as problems found by reading, not failures that had been seen happening.

## Saying how sure a fix is

The results have labels too:

- Fixed and re-tested
- Fixed, not specifically tested
- Only confirmable after a deploy, which means after the new version is online
- Improved, not finished
- Found later and fixed

## What the checks did not catch

When that list was written, the type check and the three test scripts of that time passed. The lint check gave 2 warnings. The list still had 31 items.

One of them was about the 3D desk. While it started up, it kept a simulated phone busy for about 18 seconds in total, in pieces of up to 5 seconds. None of the scripts measured loading time. The speed fixes are in [the post about loading faster on phones](/blog/faster-3d-website-on-phones).

> **Keep in mind:** The phone checks for that list ran in a desktop browser at phone sizes, not on a real phone.

## Inside the product

This site has [a chat you can ask about me](/chat). When an AI model is set up, it is told to use only the facts it is given, and never to guess. If the facts do not cover a question about me, it should say it does not know and link to the contact form.

Those facts come mostly from the same data the home page uses, such as my jobs, projects and skills.

If no model is set up, or the model fails, simpler code answers from the site's own data. It looks for project names, then skills, then topics like music or awards. It knows that "nextjs" and "Next.js" are the same thing. When nothing matches, it says it can't answer.

The chat has limits as well. The chat box takes up to 8 messages a minute, with 500 characters in each. The server has looser limits of its own behind that.

> **Good to know:** Being told not to guess is an instruction, not a guarantee. The chat itself says it can make mistakes.

In my job, I work on an AI assistant for healthcare workers, on the web and on phones.

## Tools on my list

Claude, Grok Build and ChatGPT are on my skills list, next to LLMs, the kind of AI model behind chat assistants.
