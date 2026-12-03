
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

const GOLD_KEY = process.env.GOLD_API_KEY;

let goldCache = null;
let goldLastFetch = 0;

app.get("/api/gold-history", async (req, res) => {
    if (!GOLD_KEY) {
        return res.status(500).json({
            error: "Gold API key is missing"
        });
    }

    if (goldCache && Date.now() - goldLastFetch < 6 * 3600000) {
        return res.json({ ...goldCache, cached: true });
    }

    try {
        const end = Math.floor(Date.now() / 1000);
        const start = end - 30 * 24 * 3600;

        const url = new URL("https://api.gold-api.com/history");

        url.searchParams.set("symbol", "XAU");
        url.searchParams.set("startTimestamp", start);
        url.searchParams.set("endTimestamp", end);
        url.searchParams.set("groupBy", "day");
        url.searchParams.set("aggregation", "avg");
        url.searchParams.set("orderBy", "asc");

        const response = await fetch(url, {
            headers: { "x-api-key": GOLD_KEY }
        });
        const data = await response.json();

        if (!response.ok || !Array.isArray(data)) {
            throw new Error(data.error || "Gold API request failed");
        }

        goldCache = {
            prices: data.map(item => ({
                day: String(item.day).slice(0, 10),
                price: Number(item.avg_price)
            })),
            source: url.href
        };

        goldLastFetch = Date.now();

        res.json({ ...goldCache, cached: false });

    } catch (error) {
        console.error("Gold API error:", error.message);
        res.status(502).json({
            error: "Unable to retrieve gold history"
        });
    }
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
