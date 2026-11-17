import { redirect } from "next/navigation";

/** /verify?code=ABC → /verify/ABC (lets the landing-page form work without JavaScript). */
export default async function VerifyIndex({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  const clean = (code ?? "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  redirect(clean ? `/verify/${clean}` : "/");
}
