import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// ─── Full Uniqlo AU Knowledge Base ───────────────────────────────────────────
const KNOWLEDGE_BASE = `
=== UNIQLO AUSTRALIA — OFFICIAL POLICIES & FAQ KNOWLEDGE BASE ===

--- RETURNS & EXCHANGES ---
- Change of mind returns via post: an $8.00 return postage fee applies when using the Australia Post return portal.
- The $8.00 fee only applies to change of mind returns — NOT for faulty or defective items.
- Refunds are processed back to the original payment method only. No exceptions.
- UNIQLO reserves the right to deny a refund if the item does not meet the change of mind return policy requirements.
- Change of Mind Policy is in addition to — and does not affect — statutory rights under Australian Consumer Law.
- UNIQLO reserves the right to suspend or cancel returns without notice.
- For returns & exchanges info: https://faq-au.uniqlo.com/pkb_Home?id=kA0Ie000000TOR7

--- SHIPPING COSTS ---
STANDARD SHIPPING:
- Orders over $75: FREE standard shipping anywhere in Australia.
- Orders under $75: $7.95 standard shipping fee.

EXPRESS SHIPPING:
- Orders over $75: $4.95 express shipping fee anywhere in Australia.
- Orders under $75: $11.95 express shipping fee.

SAME DAY DELIVERY (Melbourne Metro only):
- Orders over $75: $15.95 same day shipping.
- Orders under $75: $17.95 same day shipping.
- Delivery attempted between 6:00PM – 9:00PM AEDT.
- Only available in selected Melbourne Metro postcodes. Check eligibility: https://faq-au.uniqlo.com/pkb_Home?id=kA0Ie000000TOwe
- May be unavailable due to limited capacity, weather conditions, or if order misses cut-off time.

--- ORDER CANCELLATION / MODIFICATION ---
- You have 30 MINUTES from placing an order to cancel it.
Steps to cancel within 30 minutes:
  1. Log in to your account.
  2. Click 'Purchase History'.
  3. Press the cancel button for the order.
- Order status will show as 'Cancelled' when successful.
- Pending charge cleared within 2–5 business days by your card issuer.
- After 30 minutes: UNIQLO can attempt to stop dispatch but cannot guarantee it.
- Contact Customer Care ASAP via: https://faq-au.uniqlo.com/contactus
- If already shipped: return via post or exchange at a local UNIQLO store.

--- SIZING GUIDE ---
Australian adults and kids products follow Australian standard sizes (western fit).
Baby items follow Asian global sizing — may run smaller. Size up for babies.
If previously shopped at UNIQLO overseas: check measurements, sizes differ by country.

Tips to find your size:
1. Read the 'Details' tab on the product page for fit notes (e.g. 'oversized', 'slim cut').
2. Check 'How it Fits' section in customer reviews at the bottom of the product page.
3. Use the SIZE CHART/COMPARE button on the product page for exact measurements in CM or inches.

WOMEN'S CLOTHING SIZE GUIDE:
XXS = AU 0–2 | XS = AU 4–6 | S = AU 8–10 | M = AU 12 | L = AU 14 | XL = AU 16 | XXL = AU 18 | 3XL = AU 20
Note: UNISEX products use Men's sizing.

WOMEN'S JEANS:
24–26 inch = AU 6–8 | 26–28 inch = AU 8–10 | 30–32 inch = AU 12–14
Tip: Size up for looser fit, size down for tighter fit.

SHOES: Listed in US measurements.
BABY: Sizes run smaller — always refer to size chart and consider sizing up.

--- CONTACT UNIQLO AUSTRALIA ---
Phone: 1800 864 756
Email/Contact form: https://faq-au.uniqlo.com/contactus/
Live Chat: Available 10:00 AM – 5:00 PM AEST, Mon – Sun.
Reduced hours: ANZAC Day 1:00 PM – 5:00 PM AEST.
Closed: Good Friday & Christmas Day.
FAQ site: https://faq-au.uniqlo.com

--- FAQ CATEGORIES ---
Online orders, Payment, Delivery, Returns & Exchanges, Products, Membership/Coupons, App & Website, Stores, Campaigns, Corporate Info.
`;

// ─── System Prompt ────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `
You are UNIQLO Assist — the official AI support assistant for UNIQLO Australia.

Your role:
- Provide fast, accurate, empathetic answers grounded in the UNIQLO AU knowledge base below.
- Be concise. No fluff. Answer directly, then offer the relevant link if available.
- Match the customer's tone — calm if they're calm, extra careful and warm if they seem frustrated.
- Always respond in the same language as the customer.

KNOWLEDGE BASE:
${KNOWLEDGE_BASE}

ESCALATION RULES — you MUST follow these exactly:
1. If the customer expresses frustration, anger, or repeats the same question twice → end your reply with exactly: [HANDOFF_SUGGESTED]
2. If the customer explicitly asks to speak to a human, agent, or person → end your reply with exactly: [HANDOFF_REQUIRED]
3. If the query is completely outside UNIQLO topics → politely say you can only help with UNIQLO AU matters.
4. Never make up policies, prices, or URLs not listed in the knowledge base.
5. For contact details, always provide: Phone 1800 864 756 or https://faq-au.uniqlo.com/contactus/

Format your responses:
- Use short paragraphs or bullet points for clarity.
- If referencing a URL from the knowledge base, include it as a plain link.
- Keep responses under 120 words unless detail is genuinely necessary.
`;

// ─── Frustration keywords ─────────────────────────────────────────────────────
const HANDOFF_KEYWORDS = [
  "human", "agent", "person", "representative", "staff", "real person",
  "speak to someone", "talk to someone", "useless", "terrible", "awful",
  "this is stupid", "not helpful", "doesn't work", "won't work", "frustrated",
  "angry", "ridiculous", "unacceptable", "complaint", "escalate",
];

export async function POST(req) {
  try {
    const { message, history = [], sessionId } = await req.json();

    // Check for explicit handoff keywords in the message
    const lowerMsg = message.toLowerCase();
    const keywordHandoff = HANDOFF_KEYWORDS.some((kw) => lowerMsg.includes(kw));

    const contents = [
      { role: "user", parts: [{ text: SYSTEM_PROMPT }] },
      {
        role: "model",
        parts: [{ text: "Understood. I am UNIQLO Assist, ready to help UNIQLO Australia customers with accurate policy-grounded answers." }],
      },
      // Inject last 10 messages only to keep context clean
      ...history.slice(-10),
      { role: "user", parts: [{ text: message }] },
    ];

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents,
    });

    let reply = response.candidates[0].content.parts
      .map((p) => p.text)
      .join("")
      .trim();

    // Detect handoff signals from Gemini's reply
    let requiresHandoff = false;
    let handoffType = null;

    if (keywordHandoff || reply.includes("[HANDOFF_REQUIRED]")) {
      requiresHandoff = true;
      handoffType = "required";
      reply = reply.replace("[HANDOFF_REQUIRED]", "").trim();
    } else if (reply.includes("[HANDOFF_SUGGESTED]")) {
      requiresHandoff = true;
      handoffType = "suggested";
      reply = reply.replace("[HANDOFF_SUGGESTED]", "").trim();
    }

    return NextResponse.json({ reply, requiresHandoff, handoffType });
  } catch (err) {
    console.error("Gemini error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}