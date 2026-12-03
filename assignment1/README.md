# Smart Currency Converter (Al Amana Exchange)

COM4381 Web Services Technologies, Birzeit University

Project 1: Consuming RESTful Web Service APIs

First Semester 2026/2027

## Team Members

Sameer Ayman, 1221561

Laith Amro, 1230018

## About the project

We built the website of a money exchange shop in Ramallah (we used Al Amana Exchange as the example). The idea came from how these shops actually work: every morning someone has to check the rates and write the buy and sell prices on the board by hand, and customers keep asking how much their dollars or dinars are worth in shekels and how much a gram of gold costs today. Our page gets all of this from REST APIs so it is always up to date.

This is a university project only, it is not an official website of Al Amana Exchange.

What the page does:

* Rates board: shows "We Buy" and "We Sell" prices in shekels for USD, JOD, EUR and GBP, like the screen inside the shop. The shop owner can change the margin and the prices update right away.
* Converter: converts between USD, EUR, ILS, JOD and GBP, with a swap button.
* Same amount in all currencies: shows the amount you entered in all five currencies in one table.
* Rate history chart: a line chart of the selected pair for the last 7, 30, 90 or 365 days, and how much it went up or down.
* Gold prices: price of one gram of 24K, 21K and 18K gold in USD, ILS and JOD.
* API requests panel: at the bottom of the page you can see every request the page sent (method, full URL, status code, time) and open the JSON response. We added it so we can explain the REST parts during the demo without switching to Postman.

## APIs we used

We used three APIs. Fixer goes through our small Express server because it needs an API key, and we did not want the key to be visible in the browser. The other two do not need a key so the browser calls them directly with the Fetch API.

### 1. Fixer (latest exchange rates)

* Provider: apilayer, https://fixer.io
* Root URL: `https://data.fixer.io/api`
* Path: `/latest`
* Method: GET
* Query parameters: `access_key` (our key) and `symbols=USD,ILS,JOD,GBP`
* Response: JSON. The free plan always uses EUR as the base, so we calculate the other pairs from it (for example USD to ILS = rate of ILS / rate of USD).
* Our server caches the result for one hour because the free plan has a small monthly request limit. The page calls it through `GET /api/rates`.

### 2. Frankfurter (rate history)

* Provider: Frankfurter, uses the European Central Bank data, https://frankfurter.dev
* Root URL: `https://api.frankfurter.dev/v1`
* Path: `/{start date}..{end date}`, for example `/2026-11-03..2026-12-03`
* Method: GET
* Query parameters: `base` and `symbols`, for example `?base=USD&symbols=ILS`
* Response: JSON with one rate for every working day.
* Frankfurter does not have the Jordanian Dinar, so when JOD is selected the page says that there is no history for this pair.

### 3. Gold API (gold price)

* Provider: https://gold-api.com
* Root URL: `https://api.gold-api.com`
* Path: `/price/XAU` (XAU is the code of gold)
* Method: GET
* Response: JSON with the price of one ounce in USD. We divide it by 31.1035 to get the price of one gram, then multiply by 21/24 and 18/24 for 21K and 18K, and use the Fixer rates to show it in ILS and JOD.

## Technologies

* HTML, CSS and JavaScript (Fetch API)
* Node.js with Express and dotenv for the server
* Chart.js for the history chart (loaded from a CDN)

## How to run it

You need Node.js 18 or newer.

1. Open a terminal in the `assignment1` folder.
2. Install the packages:

   ```bash
   npm install
   ```

3. The `.env` file with our Fixer key is already in the folder. If you want to use your own key (you can get a free one from https://fixer.io), change the line inside it:

   ```env
   FIXER_API_KEY=YOUR_API_KEY
   ```

4. Start the server:

   ```bash
   npm start
   ```

5. Open http://localhost:3000 in the browser.

If the Fixer key is missing or wrong, the board and the converter show an error, but the history chart and gold prices still work because they do not go through our server.

We kept the `.env` file in the repo because the repo is private, so the project runs right after cloning. The key is still only used by the server and is never sent to the browser.

## Files

* `server.js`: Express server, serves the page and has the `/api/rates` route that calls Fixer
* `index.html`: the page
* `style.css`: the design
* `script.js`: all the code that calls the APIs and updates the page
* `logo.jpeg`: the shop logo
