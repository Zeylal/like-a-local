# Trip interview - tell me about a trip

Answer in any order, in any language, as roughly as you like. Bullet points, voice-memo transcripts, screenshots of bookings, PDFs and photo folders all work. Skip anything that doesn't apply. Claude turns the answers into the destination guide, one card per place, the itinerary and the diary, and asks you only for what's still missing.

## 1. The basics
- Where did you go? (country, city/region, and any day trips)
- When exactly, and for how long?
- Who were you with? (optional - leave out if you'd rather not say)
- How did you get there, and how did you get around once there?
- Where did you stay? Name, neighbourhood, and your honest opinion. Would you stay there again?

## 2. What you did
- Day by day, roughly: what did you actually do? (A photo timeline or a calendar is fine.)
- Which places did you visit? For each, one line: loved / fine / skip, and why.
- What did you book ahead, and was booking really necessary?
- Anything you planned but didn't do? Why?

## 3. Food & drink
- Restaurants, cafés, bakeries, bars and markets you tried, with a one-line verdict each.
- The dish or drink you'd tell a friend to order.
- Anywhere disappointing or overpriced?

## 4. Your perspective
- **Favourite moment** - the memory that stayed with you.
- **Worth the detour** - something that deserved the extra effort.
- **Not worth the hype** - something overrated.
- **What you brought home** - souvenirs, crafts, art, and where you bought them.
- **Things nobody told you** - practical or cultural surprises.
- **If you went back** - what you would do differently.
- Unexpected encounters, funny situations, little stories for the diary.
- Your **address book**: the independent cafés, shops and restaurants you'd send a friend to.

## 5. Practical
- Tips you'd give someone going next month.
- Mistakes you made, and tourist traps.
- How walkable was it? How many days would you recommend?
- Who would you recommend it to?

## 6. Money (if you have it)
- What you actually spent: accommodation, transport, food and drinks, tickets, shopping. Receipts and bank screenshots are fine.
- These stay as **your actual costs**. Claude adds separate **estimates** for future visitors and labels them clearly.

## 7. Photos
- The folder of photos to use. Mark your favourites for "Through my lens" and the hero picture.

---

## What Claude does with it
1. Writes the facts and practical info (history, opening hours, prices, booking links), checking official sources and adding a `checked:` date. Unconfirmed facts get `VERIFY:`.
2. Writes your personal parts **only from your answers**, polished but in your voice. Missing personal info becomes `TODO:` and shows in red while you preview.
3. Marks every place **tested** (you went) or **researched** (a suggestion you haven't tried).
4. Builds "What I actually did" from your days, and drafts "What I'd recommend" for you to approve (`recommendedDraft: true` until you do).
5. Lists everything still missing as questions at the end, and keeps the guide in `status: draft` until you say it's ready.
