import type { Metadata } from "next";
import Image from "next/image";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Connexion · Newable" };

export default function LoginPage() {
  return (
    <main className="bg-background flex min-h-dvh items-center justify-center px-4">
      <div className="bg-card shadow-soft flex w-full max-w-sm flex-col gap-6 rounded-xl border p-8">
        <Image
          src="/brand/newable-logo.png"
          alt="Newable"
          width={493}
          height={87}
          preload
          className="h-6 w-auto self-start"
        />
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">Assistant météo</h1>
          <p className="text-muted-foreground text-sm">
            Connectez-vous avec le compte qui vous a été remis.
          </p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
