"use client";

import { useFormStatus } from "react-dom";
import { LoaderCircle } from "lucide-react";

export default function BookingSubmit() {
  const { pending } = useFormStatus();
  return (
    <button
      className="w-full"
      type="submit"
      disabled={pending}
      aria-live="polite"
    >
      {pending && (
        <LoaderCircle
          size={18}
          className="motion-safe:animate-spin"
          aria-hidden="true"
        />
      )}
      {pending ? "Confirmando…" : "Confirmar agendamento"}
    </button>
  );
}
