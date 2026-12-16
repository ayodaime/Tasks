"use client";

import { SessionProvider } from "next-auth/react";
import type { ReactNode } from "react";
import ToastProvider from "@/components/Toast";
import ThemeProvider from "@/components/ThemeProvider";

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <ThemeProvider>
        <ToastProvider>{children}</ToastProvider>
      </ThemeProvider>
    </SessionProvider>
  );
}
