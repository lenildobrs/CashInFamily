import { z } from "zod";
import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";

const confirmationSchema = z.object({
  token_hash: z.string().min(1).max(2048),
  type: z.literal("invite"),
});

export async function GET(request: NextRequest) {
  const parsed = confirmationSchema.safeParse({
    token_hash: request.nextUrl.searchParams.get("token_hash"),
    type: request.nextUrl.searchParams.get("type"),
  });

  if (!parsed.success) {
    return NextResponse.redirect(new URL("/login?invite=invalid", request.url));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp(parsed.data);

  if (error) {
    return NextResponse.redirect(new URL("/login?invite=invalid", request.url));
  }

  return NextResponse.redirect(new URL("/mfa", request.url));
}
