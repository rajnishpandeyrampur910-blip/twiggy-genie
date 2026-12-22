import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Twiggy Genie",
  description: "AI food ordering over MCP.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const isVercel = process.env.VERCEL === "1";
  return (
    <html lang="en">
      <body>
        {children}
        {isVercel && <><Analytics /><SpeedInsights /></>}
      </body>
    </html>
  );
}
