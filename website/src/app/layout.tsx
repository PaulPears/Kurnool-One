import type { Metadata } from "next";
import "./globals.css";
import LayoutWrapper from "@/components/LayoutWrapper";
import { AuthProvider } from "@/context/AuthContext";
import { LanguageProvider } from "@/context/LanguageContext";

export const metadata: Metadata = {
  title: "Kurnool One | City Business Directory & Local Services",
  description: "Find local restaurants, biryani spots, hospitals, doctors, skilled electricians, plumbers, tourist places, and exclusive discounts across Kurnool City, Andhra Pradesh.",
  keywords: [
    "Kurnool",
    "Kurnool One",
    "Kurnool Business Directory",
    "Restaurants in Kurnool",
    "Konda Reddy Buruju",
    "Orvakal Rock Garden",
    "Electricians in Kurnool",
    "Doctors in Kurnool",
    "Rayalaseema Food",
  ],
  metadataBase: new URL("https://kurnoolone.com"),
  alternates: {
    canonical: "https://kurnoolone.com",
  },
  icons: {
    icon: "/favicon.png",
    apple: "/logo.png",
  },
  openGraph: {
    title: "Kurnool One | Digital City Directory & Services",
    description: "The comprehensive digital platform for Kurnool City, connecting residents with local businesses, skilled service professionals, and city offers.",
    url: "https://kurnoolone.com",
    siteName: "Kurnool One",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "/logo.png",
        width: 1024,
        height: 1024,
        alt: "Kurnool One",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kurnool One | City Business Directory & Local Services",
    description: "Discover Kurnool businesses, skilled professionals, local offers, rent houses, and city news.",
    images: ["/logo.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-slate-100 text-slate-900 font-sans antialiased selection:bg-blue-600 selection:text-white">
        <AuthProvider>
          <LanguageProvider>
            <LayoutWrapper>{children}</LayoutWrapper>
          </LanguageProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
