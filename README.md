# Data Saver for Gamers

A small web app that helps mobile gamers plan game updates around a limited data bundle, a naira budget and the next NEPA power cut.

## What it does

- **Cost per GB:** enter the size of your bundle when you bought it and what you paid, and the app works out your cost per GB and what each update "costs" in data money.
- **What fits:** list the game updates waiting on your phone or console. The app goes through them in order and marks which ones fit in your remaining data, which would only fit on their own, and which are too big. A meter shows how much of your data the suggested downloads would use and how much is left over.
- **NEPA estimator:** enter your download speed and how many hours of power you expect. For each update, and for your whole suggested queue, the app estimates the download time and tells you, playfully, whether you or NEPA wins the race.

Quick-add chips let you drop in popular games, and everything updates live as you type. Your inputs stay in the page only; nothing is sent anywhere.

## How to run it

Open `index.html` in any modern browser (double-click the file, or drag it into a browser window). There is no build step, no server and no external dependency.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure |
| `style.css` | Styling (dark theme, responsive down to phone width) |
| `app.js` | Calculations and interactivity |
| `LICENSE` | MIT License |

## Notes on the estimates

- Download time = update size in megabits ÷ speed in Mbps, using 1 GB = 1,000 MB (the decimal GB mobile networks bill by). It assumes a steady speed, so treat it as a guide.
- The "power left before NEPA" value is your own guess; the app cannot know when the power will actually go.

## About

Built with Grok Build during MLH Global Hack Week: Open Source Week.

Licensed under the MIT License.
