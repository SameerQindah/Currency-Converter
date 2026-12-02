
const convertBtn = document.getElementById("convertBtn");
const swapBtn = document.getElementById("swapBtn");
const result = document.getElementById("result");
const lastUpdated = document.getElementById("lastUpdated");
const multiResults = document.getElementById("multiResults");

const currencies = ["USD", "EUR", "ILS", "JOD", "GBP"];

convertBtn.addEventListener("click", async function () {

    const amount = Number(document.getElementById("amount").value);
    const from = document.getElementById("fromCurrency").value;
    const to = document.getElementById("toCurrency").value;

    if (!Number.isFinite(amount) || amount <= 0) {
        result.textContent = "Please enter a valid amount.";
        lastUpdated.textContent = "";
        multiResults.textContent = "";
        return;
    }

    result.textContent = "Loading...";
    lastUpdated.textContent = "";
    multiResults.textContent = "";
    convertBtn.disabled = true;

    try {
        const response = await fetch("/api/rates");
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "API request failed");
        }

        const rates = { EUR: 1, ...data.rates };

        const fromRate = rates[from];
        const toRate = rates[to];

        if (!fromRate || !toRate) {
            throw new Error("Currency rate not available");
        }

        const convertedAmount = amount * (toRate / fromRate);

        result.textContent =
            `${amount} ${from} = ${convertedAmount.toFixed(2)} ${to}`;

        lastUpdated.textContent =
            "Last Updated: " + data.date;

        showAllCurrencies(amount, from, rates);

    } catch (error) {
        result.textContent = "Error: " + error.message;
        lastUpdated.textContent = "";
        multiResults.textContent = "";
    } finally {
        convertBtn.disabled = false;
    }
});


function showAllCurrencies(amount, from, rates) {

    multiResults.textContent = "";

    const table = document.createElement("table");

    const header = document.createElement("tr");

    ["Currency", "Converted Amount"].forEach(text => {
        const th = document.createElement("th");
        th.textContent = text;
        header.appendChild(th);
    });

    table.appendChild(header);

    currencies.forEach(currency => {

        const convertedAmount =
            amount * (rates[currency] / rates[from]);

        const row = document.createElement("tr");

        const currencyCell = document.createElement("td");
        currencyCell.textContent = currency;

        const amountCell = document.createElement("td");
        amountCell.textContent = Number.isFinite(convertedAmount)
            ? convertedAmount.toFixed(2)
            : "Not available";

        row.appendChild(currencyCell);
        row.appendChild(amountCell);
        table.appendChild(row);
    });

    multiResults.appendChild(table);
}


swapBtn.addEventListener("click", function () {

    const fromCurrency = document.getElementById("fromCurrency");
    const toCurrency = document.getElementById("toCurrency");

    const temp = fromCurrency.value;

    fromCurrency.value = toCurrency.value;
    toCurrency.value = temp;

    result.textContent = "Click Convert to see the new result.";
    lastUpdated.textContent = "";
    multiResults.textContent = "";
});
