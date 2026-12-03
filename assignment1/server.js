
require("dotenv").config();

const express = require("express");
const path = require("path");

const app = express();
const PORT = 3000;

const API_KEY = process.env.FIXER_API_KEY;

app.use(express.static(path.join(__dirname)));

let cache = null;
let lastFetch = 0;

app.get("/api/rates", async (req, res) => {
    if (!API_KEY) {
        return res.status(500).json({
            error: "Fixer API key is missing"
        });
    }

    if (cache && Date.now() - lastFetch < 3600000) {
        return res.json({ ...cache, cached: true });
    }

    try {
        const url = new URL("https://data.fixer.io/api/latest");

        url.searchParams.set("access_key", API_KEY);
        url.searchParams.set("symbols", "USD,ILS,JOD,GBP");

        const response = await fetch(url);
        const data = await response.json();

        if (!response.ok || data.success !== true || !data.rates) {
            throw new Error(
                data.error?.info || "Fixer API request failed"
            );
        }

        url.searchParams.set("access_key", "HIDDEN");

        cache = {
            rates: data.rates,
            base: data.base,
            date: data.date,
            source: url.href
        };

        lastFetch = Date.now();

        res.json({ ...cache, cached: false });

    } catch (error) {
        console.error("Fixer API error:", error.message);
        res.status(502).json({
            error: "Unable to retrieve exchange rates"
        });
    }
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
