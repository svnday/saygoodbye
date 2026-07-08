import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Say Goodbye",
  description:
    "An anonymous place to write a letter or leave a voice note for someone you can no longer speak to.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <header className="border-b border-black/10 bg-white/85 backdrop-blur">
          <nav className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
            <Link className="text-sm font-semibold text-neutral-950" href="/">
              Say Goodbye
            </Link>
            <div className="flex items-center gap-4 text-sm text-neutral-600">
              <Link className="transition hover:text-neutral-950" href="/wall">
                Wall
              </Link>
              <Link className="transition hover:text-neutral-950" href="/admin">
                Admin
              </Link>
            </div>
          </nav>
        </header>
        <main className="flex flex-1 flex-col">{children}</main>
      </body>
    </html>
  );
}
