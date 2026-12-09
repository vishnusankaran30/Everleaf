import type { Metadata } from "next";
import { AppHeader } from "@/components/shell/AppHeader";
import { AppearanceStudio } from "@/components/shell/AppearanceStudio";

export const metadata: Metadata = { title: "Customize appearance", robots: { index: false, follow: false } };

export default function AppearancePage() {
  return (
    <div className="min-h-dvh">
      <AppHeader current="appearance" />
      <main className="container-app pb-40 pt-8 sm:pb-28 sm:pt-10">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">Appearance</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">Customize Everleaf</h1>
          <p className="mt-2 max-w-2xl text-fg/60">Theme, colours, fonts, buttons, cards and layout for the whole app. Changes apply instantly — press <strong>Save changes</strong> to keep them. Album pages have their own separate theme.</p>
        </div>
        <AppearanceStudio />
      </main>
    </div>
  );
}
