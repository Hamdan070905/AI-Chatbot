import "@/styles/globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "HamGPT Bot",
  description: "A unique next-gen assistant with Split-Brain and Knowledge Map UI"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
