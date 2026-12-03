const currencies = ["USD", "EUR", "ILS", "JOD", "GBP"];
const boardCurrencies = ["USD", "JOD", "EUR", "GBP"];

const names = {
    USD: "US Dollar",
    EUR: "Euro",
    ILS: "Shekel",
    JOD: "Jordanian Dinar",
    GBP: "British Pound"
};

const amountInput = document.getElementById("amount");
const fromSelect = document.getElementById("fromCurrency");
const toSelect = document.getElementById("toCurrency");
const convertBtn = document.getElementById("convertBtn");
const swapBtn = document.getElementById("swapBtn");
const result = document.getElementById("result");
const lastUpdated = document.getElementById("lastUpdated");
const multiResults = document.getElementById("multiResults");
const boardBody = document.getElementById("boardBody");
const boardDate = document.getElementById("boardDate");
const marginInput = document.getElementById("margin");
const historyDays = document.getElementById("historyDays");
const historyPair = document.getElementById("historyPair");
const historyInfo = document.getElementById("historyInfo");
const goldBody = document.getElementById("goldBody");
const goldInfo = document.getElementById("goldInfo");

const gramsInOunce = 31.1035;

let rates = null;
let ratesDate = "";
let chart = null;
let historyRequest = 0;

async function loadRates() {
    const response = await fetch("/api/rates");
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "API request failed");
    }

    rates = { EUR: 1, ...data.rates };
    ratesDate = data.date;
}

function showBoard() {
    let margin = Number(marginInput.value);

    if (!Number.isFinite(margin) || margin < 0) {
        margin = 0;
    }

    boardBody.textContent = "";

    boardCurrencies.forEach(code => {
        const shekels = rates.ILS / rates[code];
        const buy = shekels * (1 - margin / 100);
        const sell = shekels * (1 + margin / 100);

        const row = document.createElement("tr");
        row.innerHTML = `
            <td><strong>${code}</strong><small>${names[code]}</small></td>
            <td>${buy.toFixed(3)}</td>
            <td>${sell.toFixed(3)}</td>
        `;
        boardBody.appendChild(row);
    });

    boardDate.textContent = "Updated " + ratesDate;
}

async function convert() {
    const amount = Number(amountInput.value);
    const from = fromSelect.value;
    const to = toSelect.value;

    if (!Number.isFinite(amount) || amount <= 0) {
        result.textContent = "Please enter a valid amount.";
        lastUpdated.textContent = "";
        multiResults.textContent = "";
        return;
    }

    result.textContent = "Loading...";
    convertBtn.disabled = true;

    try {
        if (!rates) {
            await loadRates();
            showBoard();
        }

        if (!rates[from] || !rates[to]) {
            throw new Error("Currency rate not available");
        }

        const convertedAmount = amount * (rates[to] / rates[from]);

        result.textContent = `${amount} ${from} = ${convertedAmount.toFixed(2)} ${to}`;
        lastUpdated.textContent = "Last updated: " + ratesDate;

        showAllCurrencies(amount, from);
    } catch (error) {
        result.textContent = "Error: " + error.message;
        lastUpdated.textContent = "";
        multiResults.textContent = "";
    } finally {
        convertBtn.disabled = false;
    }
}

function showAllCurrencies(amount, from) {
    multiResults.textContent = "";

    const table = document.createElement("table");
    const header = document.createElement("tr");

    ["Currency", "Amount"].forEach(text => {
        const th = document.createElement("th");
        th.textContent = text;
        header.appendChild(th);
    });

    table.appendChild(header);

    currencies.forEach(currency => {
        const convertedAmount = amount * (rates[currency] / rates[from]);

        const row = document.createElement("tr");
        const currencyCell = document.createElement("td");
        const amountCell = document.createElement("td");

        currencyCell.textContent = currency;
        amountCell.textContent = Number.isFinite(convertedAmount)
            ? convertedAmount.toFixed(2)
            : "Not available";

        if (currency === from) {
            row.className = "selected";
        }

        row.appendChild(currencyCell);
        row.appendChild(amountCell);
        table.appendChild(row);
    });

    multiResults.appendChild(table);
}

function formatDay(date) {
    return date.toISOString().slice(0, 10);
}

function clearChart(message) {
    if (chart) {
        chart.destroy();
        chart = null;
    }
    historyInfo.textContent = message;
}

async function loadHistory() {
    const from = fromSelect.value;
    const to = toSelect.value;
    const days = Number(historyDays.value);

    historyPair.textContent = from + " to " + to;
    historyRequest++;

    if (from === to) {
        clearChart("Pick two different currencies to see the history.");
        return;
    }

    if (from === "JOD" || to === "JOD") {
        clearChart("Frankfurter does not have the Jordanian Dinar, so there is no history for this pair.");
        return;
    }

    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);

    const url = `https://api.frankfurter.dev/v1/${formatDay(start)}..${formatDay(end)}?base=${from}&symbols=${to}`;

    historyInfo.textContent = "Loading history...";
    const requestNumber = ++historyRequest;

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (requestNumber !== historyRequest) {
            return;
        }

        if (!response.ok) {
            throw new Error(data.message || "Request failed");
        }

        const labels = Object.keys(data.rates);
        const values = labels.map(day => data.rates[day][to]);

        if (values.length === 0) {
            clearChart("No data for this period.");
            return;
        }

        drawChart(labels, values, from + " to " + to);

        const first = values[0];
        const last = values[values.length - 1];
        const change = (last - first) / first * 100;
        const direction = change >= 0 ? "went up" : "went down";

        historyInfo.textContent =
            `1 ${from} was ${first.toFixed(4)} ${to} on ${labels[0]} and ${last.toFixed(4)} ${to} on ${labels[labels.length - 1]}. ` +
            `It ${direction} ${Math.abs(change).toFixed(2)}% in this period.`;
    } catch (error) {
        if (requestNumber === historyRequest) {
            clearChart("Could not load history: " + error.message);
        }
    }
}

function drawChart(labels, values, title) {
    if (typeof Chart === "undefined") {
        historyInfo.textContent = "Chart library did not load.";
        return;
    }

    if (chart) {
        chart.destroy();
    }

    chart = new Chart(document.getElementById("historyChart"), {
        type: "line",
        data: {
            labels: labels,
            datasets: [{
                label: title,
                data: values,
                borderColor: "#f1c75b",
                backgroundColor: "rgba(241, 199, 91, 0.15)",
                fill: true,
                pointRadius: 0,
                tension: 0.2
            }]
        },
        options: {
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: { ticks: { color: "#c4b994", maxTicksLimit: 8 }, grid: { color: "rgba(255,255,255,0.05)" } },
                y: { ticks: { color: "#c4b994" }, grid: { color: "rgba(255,255,255,0.08)" } }
            }
        }
    });
}

async function loadGold() {
    try {
        const response = await fetch("https://api.gold-api.com/price/XAU");
        const data = await response.json();

        if (!response.ok || !data.price) {
            throw new Error(data.error || "Request failed");
        }

        const gramUsd = data.price / gramsInOunce;

        goldBody.textContent = "";

        [24, 21, 18].forEach(karat => {
            const usd = gramUsd * karat / 24;
            const row = document.createElement("tr");

            row.innerHTML = `
                <td>${karat}K</td>
                <td>${usd.toFixed(2)}</td>
                <td>${rates ? (usd * rates.ILS / rates.USD).toFixed(2) : "n/a"}</td>
                <td>${rates ? (usd * rates.JOD / rates.USD).toFixed(2) : "n/a"}</td>
            `;
            goldBody.appendChild(row);
        });

        goldInfo.textContent =
            `One ounce is ${data.price.toFixed(2)} USD right now (updated ${new Date(data.updatedAt).toLocaleString()}). ` +
            "These are market prices, jewelers usually add a making fee on top.";
    } catch (error) {
        goldBody.innerHTML = `<tr><td colspan="4" class="muted">Could not load gold prices</td></tr>`;
        goldInfo.textContent = error.message;
    }
}

convertBtn.addEventListener("click", convert);

amountInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
        convert();
    }
});

swapBtn.addEventListener("click", function () {
    const temp = fromSelect.value;
    fromSelect.value = toSelect.value;
    toSelect.value = temp;

    if (rates) {
        convert();
    }
    loadHistory();
});

fromSelect.addEventListener("change", loadHistory);
toSelect.addEventListener("change", loadHistory);
historyDays.addEventListener("change", loadHistory);

marginInput.addEventListener("input", function () {
    if (rates) {
        showBoard();
    }
});

loadRates()
    .then(() => {
        showBoard();
        convert();
    })
    .catch(error => {
        boardDate.textContent = "Could not load rates";
        result.textContent = "Error: " + error.message;
    })
    .finally(loadGold);

loadHistory();
