import { bad, errMsg, ok } from "@/lib/api";
import { guardApi } from "@/lib/auth";
import { getCloudinaryUsage } from "@/lib/cloudinary-server";

export async function GET() {
  const g = await guardApi(); if (g) return g;
  try { return ok({ usage: await getCloudinaryUsage() }); } catch (e) { return bad(errMsg(e), 502); }
}
