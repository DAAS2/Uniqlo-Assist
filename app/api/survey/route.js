import { NextResponse } from "next/server";
import supabase from "@/lib/supabase";

export async function POST(req) {
  try {
    const { sessionId, category, freeText } = await req.json();

    const { error } = await supabase
      .from("survey_responses")
      .insert({ session_id: sessionId, category, free_text: freeText });

    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }
}