// ---------- Settings ----------
// Backend address (run server.js locally to use it)
const BACKEND_URL = "http://localhost:3000/predict";

// ---------- Page elements ----------
const form = document.getElementById("predict-form");
const resultBox = document.getElementById("result");
const resultLabel = document.getElementById("result-label");
const resultScore = document.getElementById("result-score");
const resultEmi = document.getElementById("result-emi");
const resultReasons = document.getElementById("result-reasons");
const bar = document.getElementById("bar");

// ---------- Backup prediction ----------
// Same formula as server.js. Used when the backend is not running (e.g. GitHub Pages)
function backupPredict(d) {
  let points = 0;
  const reasons = [];

  // EMI for the new loan (assuming 10% yearly interest)
  const months = d.years * 12;
  const r = 0.10 / 12;
  const emi = (d.amount * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);

  // 1. Credit score (max 40 points)
  if (d.credit >= 750) {
    points += 40;
    reasons.push("Excellent credit score.");
  } else if (d.credit >= 700) {
    points += 30;
    reasons.push("Good credit score.");
  } else if (d.credit >= 650) {
    points += 18;
    reasons.push("Average credit score. A higher score improves your chances.");
  } else if (d.credit >= 550) {
    points += 8;
    reasons.push("Low credit score. Pay bills on time to improve it.");
  } else {
    reasons.push("Very low credit score. This is the biggest problem for approval.");
  }

  // 2. Debt-to-income ratio (max 30 points)
  const ratio = (d.existing + emi) / d.income;
  if (ratio <= 0.3) {
    points += 30;
    reasons.push("Your EMIs are comfortably affordable for your income.");
  } else if (ratio <= 0.45) {
    points += 20;
    reasons.push("Your EMIs take a fair part of your income.");
  } else if (ratio <= 0.6) {
    points += 8;
    reasons.push("Your total EMIs would be too high for your income. Try a smaller loan or longer tenure.");
  } else {
    reasons.push("Your total EMIs would be far above what your income can handle.");
  }

  // 3. Employment (max 15 points)
  if (d.employment === "salaried") {
    points += 15;
    reasons.push("Salaried income is considered stable.");
  } else if (d.employment === "business") {
    points += 10;
  } else {
    reasons.push("No regular income makes approval difficult.");
  }

  // 4. Age (max 10 points)
  if (d.age >= 21 && d.age <= 58) points += 10;
  else if (d.age >= 18 && d.age <= 65) points += 5;
  else reasons.push("Your age is outside the usual limit for loans.");

  // 5. Loan amount compared to yearly income (max 5 points)
  if (d.amount <= d.income * 12 * 5) points += 5;
  else reasons.push("The loan amount is very large compared to your yearly income.");

  // Final decision
  let label = "Likely Rejected ❌";
  if (points >= 65) label = "Likely Approved ✅";
  else if (points >= 45) label = "Needs Review ⚠️";

  return { score: points, label: label, emi: Math.round(emi), reasons: reasons };
}

// ---------- Get prediction (backend first, backup if it fails) ----------
async function getPrediction(data) {
  try {
    const response = await fetch(BACKEND_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    return await response.json();
  } catch (error) {
    return backupPredict(data);
  }
}

// ---------- Show result ----------
function showResult(result) {
  resultBox.classList.remove("hidden");
  resultLabel.textContent = result.label;
  resultScore.textContent = "Approval score: " + result.score + " / 100";
  resultEmi.textContent = "Estimated monthly EMI for this loan: ₹" + result.emi.toLocaleString("en-IN");
  bar.style.width = result.score + "%";

  if (result.score >= 65) bar.style.background = "#2e9e4f";
  else if (result.score >= 45) bar.style.background = "#e8b11a";
  else bar.style.background = "#d9382f";

  resultReasons.innerHTML = "";
  result.reasons.forEach(function (reason) {
    const li = document.createElement("li");
    li.textContent = reason;
    resultReasons.appendChild(li);
  });
}

// ---------- Form submit ----------
form.addEventListener("submit", async function (e) {
  e.preventDefault();

  const data = {
    age: Number(document.getElementById("age").value),
    employment: document.getElementById("employment").value,
    income: Number(document.getElementById("income").value),
    credit: Number(document.getElementById("credit").value),
    existing: Number(document.getElementById("existing").value),
    amount: Number(document.getElementById("amount").value),
    years: Number(document.getElementById("years").value)
  };

  const result = await getPrediction(data);
  showResult(result);
});
