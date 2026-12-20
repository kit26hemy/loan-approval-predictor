// Simple beginner-level backend using Node.js + Express
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = 3000;

app.use(cors());          // allows the frontend to talk to this server
app.use(express.json());  // lets us read JSON sent from the frontend

// The prediction formula: a simple points system, not real machine learning
function predictLoan(d) {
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

// Test route
app.get("/", (req, res) => {
  res.send("Loan Approval Predictor backend is running!");
});

// Main route: frontend sends the form data, we send back the prediction
app.post("/predict", (req, res) => {
  const data = {
    age: Number(req.body.age) || 25,
    employment: req.body.employment || "salaried",
    income: Number(req.body.income) || 1,
    credit: Number(req.body.credit) || 300,
    existing: Number(req.body.existing) || 0,
    amount: Number(req.body.amount) || 1000,
    years: Number(req.body.years) || 1
  };
  res.json(predictLoan(data));
});

app.listen(PORT, () => {
  console.log("Server running at http://localhost:" + PORT);
});
