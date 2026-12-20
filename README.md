# AI Loan Approval Predictor

A simple website that predicts whether a loan is likely to be Approved, Needs Review, or Rejected, based on basic details like income, credit score and existing EMIs.

This is a learning project. The prediction is a simple points system, not real machine learning.

- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Node.js + Express (`server.js`)

## Run locally in VS Code

1. Install Node.js from https://nodejs.org
2. Open this folder in VS Code, then open the terminal (Ctrl + `)
3. Install packages:
   ```
   npm install
   ```
4. Start the backend:
   ```
   npm start
   ```
5. Open `index.html` (Live Server extension, or just double-click it)

If the backend is not running, the website still works using the same formula copied inside `script.js`.

## Publish on GitHub Pages

1. Create a new repository on GitHub
2. In the VS Code terminal:
   ```
   git init
   git add .
   git commit -m "Loan approval predictor"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
   git push -u origin main
   ```
3. On GitHub: Settings, then Pages, then set Source to "Deploy from a branch", choose `main` and `/ (root)`, and Save
4. Your site will be live at `https://YOUR-USERNAME.github.io/YOUR-REPO/`

Note: GitHub Pages only hosts the frontend. The Node backend runs only on your computer.
