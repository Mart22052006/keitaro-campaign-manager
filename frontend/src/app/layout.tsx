import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Кампании Keitaro",
  description: "Создание кампаний и редактирование потоков Keitaro",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru">
      <body className="min-h-screen bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
