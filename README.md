# LeetLevel

**A daily DSA game that turns Striver's A2Z sheet into a roadmap you actually finish.** Solve the real problem on LeetCode, keep your streak alive, and write old problems again from memory so they stick.

![The home screen: Bit the cat, today's questions and the roadmap](docs/home.png)

- [Why I made it](#why-i-made-it)
- [Why use it](#why-use-it)
- [How a day works](#how-a-day-works)
- [Every feature](#every-feature)
- [Run it](#run-it)
- [How it's built](#how-its-built)

## Why I made it

I want to practise DSA every day, and I stop by Wednesday. I'm tired, unsolved problems pile up, and I can't see how far I've come or what to do next. One missed day turns into a missed week.

LeetLevel is that week as a game. What gets you through it in the game is what gets you through it in real life.

## Why use it

A problem sheet tells you what to solve. It doesn't get you to open it on a tired Wednesday.

| What goes wrong | What LeetLevel does |
| --- | --- |
| "What do I even study next?" | Shows the next three questions on the sheet, every day |
| Starting is the hardest part | Asks for one question. An easy one first makes the next two cost half the energy |
| A missed day turns into a missed week | A streak freeze covers one missed day, so you can come back |
| You solve a question once and forget it | Brings it back after 2, 7 and 21 days, to write again from memory |
| Your old solution is one click away on LeetCode | You redo it here, on a blank page with no LeetCode link, and AI checks it |
| You know the topic, but not when to use it | Lessons train you to spot the pattern before you write any code |
| You get stuck and open the solution | Bit the cat gives you a hint, then a deeper one, and never the answer |
| Points in a game don't teach you anything | A question only counts once you've solved it on LeetCode |

## How a day works

1. **Open the home screen.** It shows your streak and today's questions.
2. **Press a question.** Read a short summary and an example.
3. **Solve it on LeetCode.** One button opens the real problem.
4. **Come back.** LeetLevel checks your public LeetCode profile, or you press **I solved it**. The question is ticked off and your streak is safe.
5. **Redo an old one.** When a question marked **Revise** is on the list, write it again from memory, and Bit checks your code.

One new question is enough. The rest is there if you want more.

## Every feature

### Striver's A2Z sheet as a roadmap

The roadmap follows [Striver's A2Z DSA sheet](https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/), in his order: 17 topics, from the basics to dynamic programming, tries and advanced strings. It has the 249 questions from the sheet that are on LeetCode, with their LeetCode names.

It shows how many you've solved, how many are left, where you are and the date you'll finish at your pace. 11 questions need LeetCode Premium. They're marked as extras and don't count towards the total, so 238 is the number to beat.

### A page for every topic

Press a topic, such as Arrays, to see all its questions step by step. Each one shows its difficulty, whether you've solved it, and a link to LeetCode. The next one to do is highlighted.

![The Arrays page, with its questions in order](docs/topic.png)

### A summary of every question

Every question has a short summary in plain words, at least one example, and in most cases a picture of the example. If you don't know where to start, **Show me a plan** names the pattern and gives you three steps to think through.

![A question with its picture, example and LeetCode link](docs/question.png)

### Solve on LeetCode, come back, tick it off

Enter your LeetCode username once. When you come back from LeetCode, the game looks for an accepted solution from today and ticks the question off by itself. It reads only your public profile and never asks for a password. If the check isn't available, the **I solved it** button does the same job.

### Revision from memory

Solving a question once isn't the same as knowing it. A solved question comes back **2 days later, then after 7 more days, then after 21 more**, mixed in with the new questions.

You redo it inside LeetLevel, on a blank page with no LeetCode link, because your old solution is waiting for you there. **Then AI reads your code.** Press **Check my code**, and Bit says if the solution looks right, in any programming language.

- **Right?** It comes back later, and after the third time it counts as learned.
- **Not yet?** Bit names an input where your code fails and asks a question that points towards the fix, never the corrected code. Fix it and check again, or see it again tomorrow.
- **Forgot it completely?** Open the plan for three steps to get going.

At most two come back on any day, so revision never buries you. AI can be wrong, so you always have the last word. Without an API key, the page gives you a checklist to check the code yourself.

![Writing a solved question again from memory](docs/revise.png)

### A daily lesson

There's one lesson per real day, and the next one opens at midnight. You sit at your desk in the evening with a few questions waiting and about four minutes on the clock.

1. **Pick a question** from the pile.
2. **Spot the pattern**, such as two pointers or binary search. A wrong pick tells you why, and the question comes back the next day.
3. **Get a plan** of three steps. The clock stops here.
4. **Solve it on LeetCode.** A question only clears once it's solved for real.

![A lesson: which pattern fits this question?](docs/lesson.png)

Each weekday feels like a real one. On Wednesday you start tired, on Friday you have plans, and on Saturday you slept badly.

### Energy and backlog

- **Energy** drops as the evening goes on and when you solve questions. Run out and you fall asleep at the desk. Going to bed early gives you more for tomorrow.
- **Warm up** with an easy question, and the next two cost half the energy. Start cold on a harder one, and it costs almost double.
- **Chai** gives you energy for a little time. **Hints** rule out wrong patterns.
- **Backlog** is everything you left unsolved. If it reaches 18, the week ends.

### A streak that forgives one bad day

The big flame in the top bar is your streak, next to a Monday to Sunday tracker. One question solved on LeetCode keeps it going.

You start with one streak freeze, which covers a missed day. Every five days in a row earns another, and you can hold two. Miss two days in a row and the week ends. Your roadmap and solved questions always stay.

### Bit, the study coach

Bit is the cat, and also a chatbot. Press the cat in the corner to chat.

- **Plan:** "What should I study today?" or "How much is left?"
- **Log:** "I solved 2 stack problems" ticks them off your roadmap.
- **Get unstuck:** describe the problem and Bit gives you a hint, then a deeper one. Bit is built never to give the solution.
- **Get going again:** "I missed yesterday" gets you a small first step, not a lecture.

Bit works without any setup, using built-in replies. With a free Cohere key, AI writes the answers.

![Chatting with Bit the cat](docs/coach.png)

### Small things

- A pixel-art bedroom that changes with the time, your energy and your backlog
- A **Home** button on every other screen
- Works on laptops and phones
- Sound effects you can switch off
- No account, and your progress is saved in your own browser
- Keys in a lesson: `1` to `9` to choose, `C` for chai, `H` for a hint, `S` to stop for the night, `Esc` to pause

## Run it

Open `index.html` in a browser. There's no build step. Opened this way, you press **I solved it** yourself, and Bit uses the built-in replies.

**To check LeetCode automatically**, import the repo on [Vercel](https://vercel.com/new) and keep the default settings. LeetCode has no official API for this, so if the check fails, the **I solved it** button comes back.

**To turn on AI**, for Bit's replies and the code check, create a free trial key in the [Cohere dashboard](https://dashboard.cohere.com/api-keys) and set it as `COHERE_API_KEY` in the Vercel project's environment variables. Never commit the key. A trial key allows 1,000 calls a month, shared by everyone who opens the link. When they run out, Bit goes back to the built-in replies and the page asks you to check your own code.

**To record a demo**, add `#week` to the address and reload. Seven days play in a row, solved questions come back for revision at once, and nothing is saved.

**To run the tests:**

```
npm test
```

## How it's built

Plain HTML, CSS and JavaScript, plus three serverless functions. The art is drawn in code and the sounds are synthesised.

| File | What it does |
| --- | --- |
| `js/sheet.js` | The question list: order, summaries, examples and pictures |
| `js/patterns.js`, `js/problems.js` | Patterns, plans and LeetCode links |
| `js/pictures.js` | Draws the pictures |
| `js/engine.js` | Lesson rules, energy, streak and freezes |
| `js/daily.js` | Real days and the midnight unlock |
| `js/revise.js` | When a solved question comes back |
| `js/profile.js` | Solved questions and XP, saved in the browser |
| `js/plan.js`, `js/coach.js` | Progress, built-in replies and the chat window |
| `js/home.js`, `js/ui.js` | Home screen, topic pages and every other screen |
| `js/scene.js`, `js/sprites.js`, `js/sound.js` | The bedroom, Bit and the sounds |
| `js/leetcode.js`, `api/leetcode.mjs` | LeetCode profile check |
| `api/coach.mjs` | Bit's AI replies, from Cohere |
| `api/check.mjs` | The AI check of rewritten solutions, from Cohere |
| `api/_cohere.mjs` | The call to Cohere, shared by both |

## Credits

The question order comes from Striver's A2Z DSA sheet by Raj Vikramaditya (takeUforward). The summaries and examples are written for this game. Fonts are Pixelify Sans and Atkinson Hyperlegible, with licences in `fonts/`. LeetLevel is not affiliated with takeUforward or LeetCode.

Built for LARPATHON 2026 with help from Claude Code.
