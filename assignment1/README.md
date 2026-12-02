
# Smart Currency Converter

## Course Information
- **Course:** COM4381 – Web Services Technologies
- **Assignment:** Project 1 – Consuming RESTful Web Service APIs
- **University:** Birzeit University
- **Semester:** First Semester 2026/2027

## Team Members
- **Sameer Ayman** – Student ID: 1221561
- **Laith Amro** – Student ID: 1230018

## Project Description
Smart Currency Converter is a web application that allows users to convert money between different currencies using exchange rates retrieved from the Fixer REST API.

The project features an exchange-shop-themed interface inspired by Al Amana Exchange, Ramallah, as a real-world demonstration scenario.

This is an educational university project and is not an official service of Al Amana Exchange.

The application supports USD, EUR, ILS, JOD, and GBP.

## Main Features
- Currency conversion using Fixer exchange rates.
- Swap currencies with one click.
- Display the last exchange-rate update date.
- Convert an amount into multiple currencies simultaneously.
- Handle invalid input and API errors.

## Technologies Used
- HTML5
- CSS3
- JavaScript (Fetch API)
- Node.js
- Express.js
- dotenv
- Fixer REST API

## REST API Information
- **Provider:** Fixer.io
- **HTTP Method:** GET
- **Endpoint:** https://data.fixer.io/api/latest
- **Response Format:** JSON
- **Query Parameters:** access_key, symbols
- **Resource:** Currency exchange rates

The frontend uses Fetch API to request data from a local Express server. The server retrieves exchange rates from Fixer while keeping the API key private.

## How to Run

1. Install Node.js (version 18 or newer).
2. Open a terminal inside the `assignment1` folder.
3. Install the required dependencies:

   ```bash
   npm install
   ```

4. Create a `.env` file inside `assignment1`:

   ```env
   FIXER_API_KEY=YOUR_API_KEY
   ```

5. Replace `YOUR_API_KEY` with your own Fixer API key.
6. Start the server:

   ```bash
   node server.js
   ```

7. Open the application in your browser:

   http://localhost:3000

## Security
The Fixer API key is stored in a local `.env` file and excluded from GitHub using `.gitignore`.

## API Documentation
https://fixer.io/documentation
