# Smart Currency Converter

COM4381 Web Services Technologies, Birzeit University

Project 1: Consuming RESTful Web Service APIs

## Team

Sameer Ayman, 1221561

Laith Amro, 1230018

## What it does

A website for a money exchange shop in Ramallah. We used Al Amana Exchange as the example, it is not their official website.

The page shows:

* Today's buy and sell prices in shekels for USD, JOD, EUR and GBP
* A converter between USD, EUR, ILS, JOD and GBP
* A chart of how a rate changed in the last 7, 30, 90 or 365 days
* Gold prices for one gram (24K, 21K and 18K)
* Gold vs Dollar: compares gold with the dollar over the last 30 days and says buy gold, sell gold or wait
* Every API request the page sends, with its status and JSON response

## APIs

* Fixer (https://fixer.io) for the latest exchange rates. It needs a key, so our Express server calls it and the page gets the rates from `/api/rates`.
* Frankfurter (https://frankfurter.dev) for the rate history chart and the dollar line in Gold vs Dollar. It does not have JOD.
* Gold API (https://gold-api.com) for today's gold price, and the last 30 days of gold prices. The history needs a key, so it also goes through our server at `/api/gold-history`.

Built with HTML, CSS, JavaScript (Fetch API), Node.js, Express and Chart.js.

## How to run

You need Node.js 18 or newer. In the `assignment1` folder run:

```bash
npm install
npm start
```

Then open http://localhost:3000

The Fixer and Gold API keys are already in the `.env` file. To use different keys, change `FIXER_API_KEY` and `GOLD_API_KEY` in that file.
