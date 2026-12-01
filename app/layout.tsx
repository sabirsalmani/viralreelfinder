import "./globals.css";

export const metadata = { title: "Viral Reel Finder", description: "Find today's viral Instagram reels" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
