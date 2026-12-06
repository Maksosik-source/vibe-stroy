import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "@fontsource-variable/playfair-display/wght.css";
import "@fontsource-variable/playfair-display/wght-italic.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "VIBE STROY — ремонт квартир под ключ в Москве и МО",
  description: "Ремонт квартир под ключ по договору. Изучите интерактивный план и рассчитайте предварительную стоимость ремонта.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ru"><body>{children}</body></html>;
}
