import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClaimShield AI | Claim Intelligence",
  description: "Organize claim evidence, identify gaps, and prepare structured next steps."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}