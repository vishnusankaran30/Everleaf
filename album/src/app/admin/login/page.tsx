import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { AppLogo } from "@/components/shell/AppLogo";
import { LoginForm } from "@/components/admin/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await isAdmin()) redirect("/admin");
  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center"><AppLogo size={44} /></div>
        <div className="card p-6">
          <h1 className="mb-1 text-xl font-semibold">Admin sign in</h1>
          <p className="mb-5 text-sm text-fg/60">Your memories, bound forever.</p>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
