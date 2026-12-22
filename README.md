# LeetLevel

A daily browser game and study coach for a real problem: wanting to practise DSA every day, and stopping by Wednesday.

![An evening in the game: a DSA problem on the desk with a notification popping up over it](docs/game.png)

## The problem

Keeping up with DSA practice is hard for ordinary reasons. You're tired, the phone keeps buzzing, and unsolved problems pile up until opening the laptop feels pointless. One missed day turns into a missed week.

## How to play

The game runs on real days. You play one evening per day for seven days, and the next evening opens at midnight.

1. **Spot the pattern.** Pick a problem from the pile and choose the pattern that solves it before the evening ends.
2. **Solve it for real.** Each problem links to its LeetCode page. Solve it there and the game checks your public LeetCode profile for it.
3. **Keep the streak.** You need one real solve before midnight. Miss two days in a row and the run ends.

What helps in real life is what helps in the game:

| In real life | In the game |
| --- | --- |
| Starting is the hardest part | An easy first problem makes the next two cost half the energy |
| The phone never stops | Notifications cover your work and drain energy until you deal with them |
| You forget what you got wrong | A wrong answer explains the pattern, and the problem comes back the next day |
| Putting things off | Unsolved problems stay on the pile, and a pile of 18 ends the run |
| Some days are bad | One solved problem is enough to save the day |

Enter your LeetCode username after an evening to turn on the check. It reads only your public list of recent accepted solutions and counts the ones from today. LeetCode has no official API for this, so if the check fails, or you play without connecting, you press **I solved it** instead.

Keys: `1` to `9` to choose, `C` for a chai break, `P` to put the phone away, `H` for a hint, `S` to stop for the night, `X` to dismiss a notification, `Esc` to pause.

## The study coach

![The study coach pop-up, with a chat on the left and the roadmap on the right](docs/coach.png)

The coach opens over the game. It keeps a roadmap of 108 problems across 15 patterns and shows how much you've done, how much is left and when you'll finish at your pace.

- Ask it what to study today.
- Tell it "I solved 2 stack problems" and it updates the roadmap.
- Describe a problem you're stuck on and it gives you a hint, then a deeper one. It is built never to give the solution.

Problems you solve through the game are added to the roadmap, and patterns you got wrong are marked on it.

## Run it

Open `index.html` in a browser. There's no build step, and progress is saved in that browser. Opened this way, or on GitHub Pages, you press **I solved it** yourself and the coach uses built-in replies.

For the automatic LeetCode check, deploy the repo to [Vercel](https://vercel.com). It needs no settings.

To also give the coach AI replies, set `ANTHROPIC_API_KEY` in the project's environment variables. The key stays on the server in `api/coach.mjs`. Never commit it, and set a spend limit on it, because anyone with the link can use the chat.

To record a demo, add `#week` to the address and reload. All seven evenings then play in a row.

## Test it

```
npm install
npm test
```

## How it's built

Plain HTML, CSS and JavaScript, plus two serverless functions. The art is drawn on a canvas and the sounds are synthesised, so there are no image or audio assets in the game.

| File | What it does |
| --- | --- |
| `js/engine.js` | Game rules |
| `js/daily.js` | Real days and the midnight unlock |
| `js/problems.js` | Problems, patterns and LeetCode links |
| `js/plan.js` | Roadmap, progress and built-in coach replies |
| `js/leetcode.js`, `api/leetcode.mjs` | LeetCode profile check |
| `api/coach.mjs` | AI coach endpoint |

Fonts: Pixelify Sans and Atkinson Hyperlegible, with licences in `fonts/`. LeetLevel is not affiliated with LeetCode.

Built for LARPATHON 2026 with help from Claude Code.
