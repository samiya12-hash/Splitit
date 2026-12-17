# ⭐ splitit — split bills, not friendships
 
I love going on trips with friends, but I hate the part at the end where nobody knows who owes whom. So I built splitit: add your friends, log who paid for what, and it tells everyone exactly who pays whom, in the fewest possible payments.
 
**🔗 Live demo:** [samiya12-hash.github.io/Splitit](https://samiya12-hash.github.io/Splitit/)
&nbsp;·&nbsp; **API docs:** [splitit-api-82wb.onrender.com/docs](https://splitit-api-82wb.onrender.com/docs)
&nbsp;·&nbsp; **🎨 Design:** [Figma]([PASTE-YOUR-FIGMA-LINK-HERE](https://www.figma.com/design/35MHtAZ0Vsukx3jli5RtDR/Split-the-Bill-%E2%80%94-UI-Design?node-id=15-136&t=aSmSsUgxHpwYpCmt-1))
> The API runs on a free server that sleeps when nobody uses it, so the **first load can take up to a minute**. After that it's fast.
<p align="center">
  <img src="https://github.com/user-attachments/assets/20b6364a-ff1b-4495-8288-83349efbcf82" alt="splitit trip page" width="49%">
  <img src="https://github.com/user-attachments/assets/5d1997be-fb9f-455d-a786-18ef15389402" alt="splitit expenses and balances" width="49%">
</p>
---
 
## ✨ Features
 
- **Trips with their own link** — create a trip, share the link, and everyone sees the same data
- **Add friends and expenses** — who paid, how much, and who shares it (not everyone has to)
- **Live balances** — who is owed money and who owes, with bars to compare at a glance
- **Settle up in the fewest payments** — e.g. 3 expenses between 4 friends settle in just 2 payments
- **"Paid!" button** — record a payback and the balances update automatically
- **Copy / Share** — copy the payment list for WhatsApp, or share the trip link from your phone
- **Responsive** — works on phones and laptops
- **Validation everywhere** — friendly errors in the browser, and the server double-checks every request
 
## 🧮 How the settle-up works
 
1. **Balance** for each person = what they paid − their fair share of every expense they were part of.
   Balances always add up to zero.
2. **Greedy settle-up:** repeatedly match the person who owes the most with the person who is owed the most,
   pay the smaller of the two amounts, and remove whoever reaches zero.
   ## 🛠 Tech stack
 
| Layer | Technology |
|---|---|
| Frontend | HTML, CSS (custom properties, Grid, Flexbox), vanilla JavaScript (ES modules) — no frameworks |
| Backend | Python, FastAPI, SQLModel (Pydantic + SQLAlchemy) |
| Database | PostgreSQL on Neon (online), SQLite (local development) |
| Hosting | GitHub Pages (frontend), Render (API) |
| Tests | Node (JS logic), pytest (Python logic) |
| Design | Figma |
 
## 🏗 Architecture
 
```mermaid
flowchart LR
    U[Browser<br/>HTML · CSS · JS] -- "fetch() JSON" --> A[FastAPI<br/>on Render]
    A -- SQLModel --> D[(PostgreSQL<br/>on Neon)]
    A -. "logic.py<br/>balances + settle-up" .- A
```
 
Every action follows one loop: **user event → API call → reload fresh data → re-render the page**.
The page is always a picture of the data, so the screen and the database never disagree.
 
## 📡 API
 
| Method | Endpoint | What it does |
|---|---|---|
| `POST` | `/trips` | Create a trip |
| `GET` | `/trips/{trip_id}` | Trip with its members and expenses |
| `POST` | `/trips/{trip_id}/members` | Add a friend |
| `DELETE` | `/trips/{trip_id}/members/{member_id}` | Remove a friend (not allowed if they're in an expense) |
| `POST` | `/trips/{trip_id}/expenses` | Add an expense (every member id is checked against the trip) |
| `DELETE` | `/trips/{trip_id}/expenses/{expense_id}` | Delete an expense |
| `GET` | `/trips/{trip_id}/settle` | Balances and the fewest payments |
 
Interactive docs: [`/docs`](https://splitit-api-82wb.onrender.com/docs)
 
## 📁 Project structure
 
```
├── index.html          Home page (create a trip)
├── trip.html           Trip page
├── css/
│   ├── tokens.css      Design tokens (colors, font, shadows) from Figma
│   └── style.css       Layout and components
├── js/
│   ├── home.js         Home page logic
│   ├── main.js         Trip page events (event → API → reload → render)
│   ├── api.js          All fetch() calls + JSON adapter
│   ├── render.js       Draws the page from state
│   ├── logic.js        Balances + settle-up (pure functions, no DOM)
│   └── logic.test.js   Tests for the logic
├── backend/
│   ├── main.py         FastAPI routes
│   ├── models.py       Database tables + request validation
│   ├── database.py     SQLite locally, Postgres online
│   ├── logic.py        Same algorithm in Python
│   └── test_logic.py   pytest tests
└── design/             Figma screenshots
```
 
## 🚀 Run it locally
 
**Requirements:** Python 3.10+, Node.js (only for the JS tests), VS Code with the Live Server extension.
 
```bash
git clone https://github.com/samiya12-hash/Splitit.git
cd Splitit
 
# backend
python -m venv .venv
.venv\Scripts\activate          # macOS/Linux: source .venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload
```
 
Then open the folder in VS Code and click **Go Live** — the app runs at `http://127.0.0.1:5500`
and talks to your local API at `http://127.0.0.1:8000`. Locally it uses a SQLite file, so no database setup is needed.
 
## ✅ Tests
 
```bash
node js/logic.test.js   # 7 tests for the JavaScript logic
pytest                  # 5 tests for the Python logic
```
