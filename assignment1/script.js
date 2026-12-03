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
const verdictBox = document.getElementById("verdict");
const reasonsList = document.getElementById("reasons");

const apiLog = document.getElementById("apiLog");

const gramsInOunce = 31.1035;

let rates = null;
let ratesDate = "";
let chart = null;
let historyRequest = 0;
let adviceChart = null;

async function callApi(name, url) {
    const startTime = Date.now();
    let status = "failed";
    let data = null;

    try {
        const response = await fetch(url);
        status = response.status;
        data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || data.message || "Request failed with status " + status);
        }

        return data;
    } catch (error) {
        if (!data) {
            data = { error: error.message };
        }
        throw error;
    } finally {
        addLogEntry(name, url, status, Date.now() - startTime, data);
    }
}

function addLogEntry(name, url, status, time, data) {
    const fullUrl = new URL(url, window.location.href).href;
    const entry = document.createElement("details");
    const summary = document.createElement("summary");
    const statusClass = status >= 200 && status < 300 ? "ok" : "bad";

    summary.innerHTML = `
        <span class="method">GET</span>
        <span class="status ${statusClass}">${status}</span>
        <strong>${name}</strong>
        <span class="time">${time} ms</span>
    `;

    const urlLine = document.createElement("p");
    urlLine.className = "url";
    urlLine.textContent = fullUrl;

    entry.appendChild(summary);
    entry.appendChild(urlLine);

    if (data && data.source) {
        const sourceLine = document.createElement("p");
        sourceLine.className = "url";
        sourceLine.textContent = "Server called: " + data.source;
        entry.appendChild(sourceLine);
    }

    const body = document.createElement("pre");
    body.textContent = JSON.stringify(data, null, 2);
    entry.appendChild(body);

    apiLog.prepend(entry);

    while (apiLog.children.length > 12) {
        apiLog.lastElementChild.remove();
    }
}

async function loadRates() {
    const data = await callApi("Fixer (through our server)", "/api/rates");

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
        const data = await callApi("Frankfurter", url);

        if (requestNumber !== historyRequest) {
            return;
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
        const data = await callApi("Gold API", "https://api.gold-api.com/price/XAU");

        if (!data.price) {
            throw new Error("No price in the response");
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

function dailyChanges(values) {
    const changes = [];

    for (let i = 1; i < values.length; i++) {
        changes.push((values[i] - values[i - 1]) / values[i - 1]);
    }

    return changes;
}

function correlation(a, b) {
    const meanA = a.reduce((sum, x) => sum + x, 0) / a.length;
    const meanB = b.reduce((sum, x) => sum + x, 0) / b.length;

    let top = 0;
    let sumA = 0;
    let sumB = 0;

    for (let i = 0; i < a.length; i++) {
        top += (a[i] - meanA) * (b[i] - meanB);
        sumA += (a[i] - meanA) ** 2;
        sumB += (b[i] - meanB) ** 2;
    }

    if (sumA === 0 || sumB === 0) {
        return 0;
    }

    return top / Math.sqrt(sumA * sumB);
}

async function loadAdvice() {
    try {
        const end = new Date();
        const start = new Date();
        start.setDate(end.getDate() - 30);

        const [goldData, dollarData] = await Promise.all([
            callApi("Gold API history (through our server)", "/api/gold-history"),
            callApi("Frankfurter (dollar for gold advice)",
                `https://api.frankfurter.dev/v1/${formatDay(start)}..${formatDay(end)}?base=USD&symbols=ILS`)
        ]);

        const goldByDay = {};
        goldData.prices.forEach(item => {
            if (Number.isFinite(item.price)) {
                goldByDay[item.day] = item.price;
            }
        });

        const days = Object.keys(dollarData.rates).filter(day => goldByDay[day]);

        if (days.length < 5) {
            throw new Error("not enough days to compare");
        }

        const gold = days.map(day => goldByDay[day]);
        const dollar = days.map(day => dollarData.rates[day].ILS);

        const r = correlation(dailyChanges(gold), dailyChanges(dollar));

        const goldNow = gold[gold.length - 1];
        const goldAverage = gold.reduce((sum, x) => sum + x, 0) / gold.length;
        const goldVsAverage = (goldNow - goldAverage) / goldAverage * 100;

        const lastWeek = dollar.slice(-6);
        const dollarWeek = (lastWeek[lastWeek.length - 1] - lastWeek[0]) / lastWeek[0] * 100;

        let score = 0;
        const reasons = [];

        if (goldVsAverage < -1) {
            score++;
            reasons.push(`Gold is ${Math.abs(goldVsAverage).toFixed(1)}% below its 30 day average, so it is cheaper than usual.`);
        } else if (goldVsAverage > 1) {
            score--;
            reasons.push(`Gold is ${goldVsAverage.toFixed(1)}% above its 30 day average, so it is more expensive than usual.`);
        } else {
            reasons.push(`Gold is close to its 30 day average (${goldVsAverage.toFixed(1)}%).`);
        }

        const dollarText =
            `The dollar went ${dollarWeek >= 0 ? "up" : "down"} ${Math.abs(dollarWeek).toFixed(1)}% against the shekel in the last week`;

        if (Math.abs(r) >= 0.3) {
            const together = r > 0;
            const goldUp = together ? dollarWeek > 0 : dollarWeek < 0;

            score += goldUp ? 1 : -1;
            reasons.push(
                `${dollarText}. This month gold moved ${together ? "together with" : "the opposite way of"} the dollar ` +
                `(correlation ${r.toFixed(2)}), so gold might go ${goldUp ? "up" : "down"} next.`
            );
        } else {
            reasons.push(
                `${dollarText}, but this month gold and the dollar were not really linked (correlation ${r.toFixed(2)}), ` +
                "so the dollar does not tell us much."
            );
        }

        if (score > 0) {
            verdictBox.textContent = "Buy gold now  |  اشتري ذهب";
            verdictBox.className = "verdict buy";
        } else if (score < 0) {
            verdictBox.textContent = "Sell gold now  |  بيع ذهب";
            verdictBox.className = "verdict sell";
        } else {
            verdictBox.textContent = "Wait for now  |  انتظر";
            verdictBox.className = "verdict wait";
        }

        reasonsList.textContent = "";
        reasons.forEach(text => {
            const li = document.createElement("li");
            li.textContent = text;
            reasonsList.appendChild(li);
        });

        drawAdviceChart(days, gold, dollar);
    } catch (error) {
        verdictBox.textContent = "Could not load the gold advice";
        verdictBox.className = "verdict";
        reasonsList.innerHTML = "";
        const li = document.createElement("li");
        li.textContent = error.message;
        reasonsList.appendChild(li);
    }
}

function drawAdviceChart(days, gold, dollar) {
    if (typeof Chart === "undefined") {
        return;
    }

    if (adviceChart) {
        adviceChart.destroy();
    }

    const goldPercent = gold.map(x => (x / gold[0] - 1) * 100);
    const dollarPercent = dollar.map(x => (x / dollar[0] - 1) * 100);

    adviceChart = new Chart(document.getElementById("adviceChart"), {
        type: "line",
        data: {
            labels: days,
            datasets: [
                {
                    label: "Gold (USD per ounce)",
                    data: goldPercent,
                    borderColor: "#f1c75b",
                    pointRadius: 0,
                    tension: 0.2
                },
                {
                    label: "Dollar (ILS per USD)",
                    data: dollarPercent,
                    borderColor: "#7fb8ff",
                    pointRadius: 0,
                    tension: 0.2
                }
            ]
        },
        options: {
            maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: "#e7d5aa" } }
            },
            scales: {
                x: { ticks: { color: "#c4b994", maxTicksLimit: 8 }, grid: { color: "rgba(255,255,255,0.05)" } },
                y: {
                    ticks: { color: "#c4b994", callback: value => value.toFixed(1) + "%" },
                    grid: { color: "rgba(255,255,255,0.08)" }
                }
            }
        }
    });
}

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
loadAdvice();
