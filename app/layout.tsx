import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Soundify | Your music, your space",
  description: "An ad-free music player for music you are allowed to play."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
