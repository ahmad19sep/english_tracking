"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { listeningBand, overallBand, readingBand } from "@/lib/domain/ielts";
import { getAuth } from "@/lib/server/auth";

const Band = z.number().min(0).max(9).multipleOf(0.5);
const Mock = z.object({
  local_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  module: z.enum(["academic", "general"]),
  listening_raw: z.number().int().min(0).max(40),
  reading_raw: z.number().int().min(0).max(40),
  writing_band: Band,
  speaking_band: Band,
  notes: z.string().max(1000).optional(),
});

export async function saveIeltsTest(input: z.input<typeof Mock>): Promise<{ error?: string }> {
  const p = Mock.safeParse(input);
  if (!p.success) return { error: "Check the scores: raw scores are 0–40, bands 0–9 in half steps." };
  const d = p.data;
  const lb = listeningBand(d.listening_raw);
  const rb = readingBand(d.reading_raw, d.module);
  const { supabase, userId } = await getAuth();
  const { error } = await supabase.from("ielts_tests").insert({
    user_id: userId,
    ...d,
    listening_band: lb,
    reading_band: rb,
    overall: overallBand([lb, rb, d.writing_band, d.speaking_band]),
  });
  if (error) return { error: "Could not save. Try again." };
  revalidatePath("/ielts");
  revalidatePath("/progress");
  return {};
}

export async function deleteIeltsTest(id: string) {
  const { supabase, userId } = await getAuth();
  await supabase.from("ielts_tests").delete().eq("id", id).eq("user_id", userId);
  revalidatePath("/ielts");
}
