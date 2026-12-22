# LeetLevel

A daily DSA game with a visible roadmap. Spot the pattern in a short lesson, solve the real problem on LeetCode, and keep your streak alive.

![The home screen: Bit the cat, today's lesson and the DSA roadmap](docs/home.png)

## The problem

I want to practise DSA every day, and I stop by Wednesday. I'm tired, unsolved problems pile up, and I can't see how far I've come or what to do next. One missed day turns into a missed week.

## How to play

The home screen shows your streak and a short list of what to do today. Press a problem to read a short summary with an example, open it on LeetCode, solve it and come back. One new problem keeps the streak.

The roadmap follows [Striver's A2Z DSA sheet](https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/): 17 topics and the 249 questions on it that LeetCode has, in his order. Press a topic to see its questions step by step. 11 of them need LeetCode Premium, so they are marked as extras and never block you.

**Revision.** A solved problem comes back after 2, 7 and 21 days, mixed in with the new ones. You write it again on a blank page inside LeetLevel, with no LeetCode link, because your old solution is one click away there. Then you check it against the example and say how it went. A bad try comes back tomorrow. The page doesn't run your code.

![Redoing a solved question on a blank page](docs/revise.png)

Or play today's lesson, where you practise spotting the pattern first:

LeetLevel gives you one lesson per real day, with about four minutes on the clock. The next one opens at midnight, and weeks run Monday to Sunday.

1. **Spot the pattern.** Pick a problem, read the question with its picture and examples, and choose the pattern that fits.
2. **Make a plan.** You get three steps to think through for that pattern. The clock stops from here on.
3. **Solve it on LeetCode.** Every question links to the real problem.
4. **Come back.** The game checks your public LeetCode profile, or you press **I solved it**. The problem is ticked off your roadmap.

![A question opened from the roadmap, with its picture, examples and LeetCode link](docs/question.png)

What helps in real life is what helps in the game:

| In real life | In the game |
| --- | --- |
| A game score impresses nobody | A problem only clears once it's solved on LeetCode |
| "What do I even study next?" | Striver's sheet as a roadmap shows what's done, what's left and where you are |
| Starting is the hardest part | An easy first problem makes the next two cost half the energy |
| Some days are bad | One real solve keeps the streak, and a freeze covers one missed day |
| You solve it once and forget it | Solved problems come back, to be written again from memory |
| You forget what you got wrong | A wrong answer explains the pattern, and the problem comes back the next day |

Two missed days in a row, or 18 problems left waiting, end the week. The roadmap stays.

Keys: `1` to `9` to choose, `C` for a chai break, `H` for a hint, `S` to stop for the night, `Esc` to pause.

## Bit, the study coach

![The chat window with Bit the cat](docs/coach.png)

Bit is the cat, and also the chatbot. Press the cat in the corner to chat. Ask what to study today or how much is left. Tell it "I solved 2 stack problems" and it ticks them off your roadmap. Describe a problem you're stuck on and it gives you a hint, then a deeper one. It is built never to give the solution.

## Run it

Open `index.html` in a browser. There's no build step, and progress is saved in that browser. Opened this way, or on GitHub Pages, you press **I solved it** yourself and the coach uses built-in replies.

For the automatic LeetCode check, deploy the repo to [Vercel](https://vercel.com). It needs no settings. The check reads only the public list of recent accepted solutions and counts the ones from today. LeetCode has no official API for this, so if it fails, the **I solved it** button comes back.

To also give the coach AI replies, set `ANTHROPIC_API_KEY` in the Vercel project's environment variables. Never commit the key, and set a spend limit on it, because anyone with the link can use the chat.

To record a demo, add `#week` to the address and reload. Seven days play in a row and nothing is saved.

## Test it

```
npm install
npm test
```

## How it's built

Plain HTML, CSS and JavaScript, plus two serverless functions. The art is drawn in code and the sounds are synthesised.

| File | What it does |
| --- | --- |
| `js/engine.js` | Lesson rules, energy, streak and freezes |
| `js/daily.js` | Real days and the midnight unlock |
| `js/sheet.js` | The question list: order, summaries, examples and pictures |
| `js/patterns.js`, `js/problems.js` | Patterns, plans and LeetCode links |
| `js/pictures.js` | Draws the pictures |
| `js/revise.js` | When a solved problem comes back |
| `js/plan.js` | Roadmap, plans and built-in coach replies |
| `js/home.js` | Home screen and roadmap |
| `js/leetcode.js`, `api/leetcode.mjs` | LeetCode profile check |
| `api/coach.mjs` | AI coach endpoint |

The question order comes from Striver's A2Z DSA sheet by Raj Vikramaditya (takeUforward). The summaries and examples are written for this game. LeetLevel is not affiliated with takeUforward.

Fonts: Pixelify Sans and Atkinson Hyperlegible, with licences in `fonts/`. LeetLevel is not affiliated with LeetCode.

Built for LARPATHON 2026 with help from Claude Code.
