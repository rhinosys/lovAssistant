import type { Metadata } from "next";
import "./globals.css";
import "@assistant-ui/react/styles/index.css";

export const metadata: Metadata = {
  title: "Assistant du LOV",
  description: "Posez vos questions sur les machines et la sécurité du fablab",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" className="dark">
      <body className="min-h-screen bg-slate-950 text-slate-50 antialiased">
        {children}
      </body>
    </html>
  );
}
