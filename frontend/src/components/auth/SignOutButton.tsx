"use client";

import { signOut } from "next-auth/react";

export function SignOutButton() {
  return (
    <button
      type="button"
      onClick={() => signOut({ callbackUrl: "/" })}
      className="rounded-[2px] border border-oj-forest/25 px-5 py-2.5 font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-forest transition-colors duration-300 hover:border-oj-forest hover:bg-oj-forest hover:text-oj-cream"
    >
      Sign out
    </button>
  );
}
