import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Docs Chat — ask questions about your PDF",
  description: "Upload a document and chat with it. Answers cite the passages they come from.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
