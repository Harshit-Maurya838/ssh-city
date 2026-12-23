import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { Figtree, JetBrains_Mono, Unbounded } from "next/font/google";
import "./globals.css";

const unbounded = Unbounded({
  variable: "--font-unbounded",
  subsets: ["latin"],
  weight: ["600", "800"],
});

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://ssh.site"),
  title: {
    default: "SSH City: learn SSH in a 3D browser game",
    template: "%s | SSH City",
  },
  description:
    "Learn SSH by typing real commands and watching a town react. Cross a bridge, catch an impostor, make your first key.",
  // The title and description of each page are copied in here by Next.js.
  openGraph: { siteName: "SSH City", type: "website" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${unbounded.variable} ${figtree.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-sea font-sans text-ink">
        {children}
        {/* Page views only. Never send an event about what a player types. */}
        <Analytics />
      </body>
    </html>
  );
}
