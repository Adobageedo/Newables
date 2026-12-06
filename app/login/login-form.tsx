"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signIn, type LoginState } from "./actions";

const initialState: LoginState = { error: null };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm">
        Adresse e-mail
        <Input
          type="email"
          name="email"
          autoComplete="email"
          required
          className="h-10"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        Mot de passe
        <Input
          type="password"
          name="password"
          autoComplete="current-password"
          required
          className="h-10"
        />
      </label>
      <p aria-live="polite" className="text-destructive min-h-5 text-sm">
        {state.error}
      </p>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Connexion…" : "Se connecter"}
      </Button>
    </form>
  );
}
