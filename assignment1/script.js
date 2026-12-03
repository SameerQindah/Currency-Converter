const currencies = ["USD", "EUR", "ILS", "JOD", "GBP"];

const amountInput = document.getElementById("amount");
const fromSelect = document.getElementById("fromCurrency");
const toSelect = document.getElementById("toCurrency");
const convertBtn = document.getElementById("convertBtn");
const swapBtn = document.getElementById("swapBtn");
const result = document.getElementById("result");
const lastUpdated = document.getElementById("lastUpdated");
const multiResults = document.getElementById("multiResults");

let rates = null;
let ratesDate = "";

async function loadRates() {
    const response = await fetch("/api/rates");
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "API request failed");
    }

    rates = { EUR: 1, ...data.rates };
    ratesDate = data.date;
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
});

loadRates()
    .then(convert)
    .catch(error => {
        result.textContent = "Error: " + error.message;
    });
