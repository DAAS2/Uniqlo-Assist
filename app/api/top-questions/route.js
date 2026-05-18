import { NextResponse } from "next/server";
import supabase from "@/lib/supabase";

const labelMap = {
  returns: "What is your return policy?",
  sizing: "How do I find my size?",
  order: "Where is my order?",
  store: "What are your store opening hours?",
  other: "How do I contact UNIQLO?",
};

const defaults = [
  "What is your return policy?",
  "How do I find my size?",
  "Where is my order?",
  "Do you offer click & collect?",
  "What are your store opening hours?",
];

export async function GET() {
  try {
    const { data, error } = await supabase
      .from("survey_responses")
      .select("category");

    if (error) throw error;

    // Count categories manually
    const counts = {};
    data.forEach(({ category }) => {
      if (category) counts[category] = (counts[category] || 0) + 1;
    });

    const sorted = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([cat]) => labelMap[cat] || cat);

    return NextResponse.json(sorted.length >= 3 ? sorted : defaults);
  } catch (err) {
    console.error(err);
    return NextResponse.json(defaults);
  }
}