# Uniqlo Assist

AI-powered customer support experience for UNIQLO Australia, built with Next.js, Google Gemini, and real-time human handoff.

## 🚀 What it does

- **Floating AI widget on every page**  
  Customers can open UNIQLO Assist from any page on the site to get instant help.

- **Top 5 questions surfaced automatically**  
  The widget shows the most frequently asked questions up front, so many users get answers with a single tap.

- **Gemini-powered answers grounded in policy**  
  The assistant uses Google Gemini to answer questions about orders, returns, shipping, sizing, and store info, using UNIQLO AU policies as context.

- **Smart human handoff**  
  If the AI detects frustration, repeated questions, or an explicit request for a human, it generates a case summary and escalates the chat to a live agent.

- **Agent dashboard view**  
  Human agents see the full chat history, the AI summary, and can continue the conversation in real time via Socket.IO.

## 🧱 Tech stack

- **Frontend:** Next.js (App Router), React, Tailwind CSS  
- **AI:** Google Gemini API  
- **Realtime:** Socket.IO for customer–agent chat  
- **Backend:** Node.js / Next.js API routes  
- **Data:** (Optional) Supabase for storing FAQs / survey data

## 🛠️ Getting started

### 1. Clone the repo

```bash
git clone https://github.com/<your-username>/Uniqlo-Assist.git
cd Uniqlo-Assist
```

### 2. Install dependencies

```bash
npm install
# or
yarn install
# or
pnpm install
```

### 3. Environment variables

Create a `.env` file in the project root:

```bash
GEMINI_API_KEY=your_gemini_api_key
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

> `.env` is **ignored by Git** via `.gitignore`.

### 4. Run the dev server

```bash
npm run dev
# http://localhost:3000
```

## 🧩 Key components

- `app/page.jsx` – main customer help page with hero, categories, and top questions
- `components/ChatWidget.jsx` – floating chat widget and conversation UI
- `server.js` – Socket.IO server and agent handoff logic
- `app/api/chat/route.js` – Gemini integration and escalation rules

## 🎯 Hackathon focus

This project was built for a UNIQLO hackathon to answer the challenge:

> How can we balance automation and human touch in modern customer service to achieve efficiency as well as effectiveness?

Uniqlo Assist aims to:
- Contain simple queries with fast, accurate AI responses  
- Escalate edge cases to humans **with full context**, so customers never need to repeat themselves

## 📄 License

MIT
