import type { Metadata } from "next";
import "./globals.css";
import LayoutWrapper from "@/components/LayoutWrapper";
import { AuthProvider } from "@/context/AuthContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { SUPPORT_CONTACT } from "@/config/contact";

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
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "Organization",
                  "@id": "https://kurnoolone.com/#organization",
                  name: "Kurnool One",
                  legalName: "Virtual Net Hub",
                  url: "https://kurnoolone.com",
                  logo: "https://kurnoolone.com/logo.png",
                  email: SUPPORT_CONTACT.email,
                  telephone: SUPPORT_CONTACT.primaryMobile.schema,
                  sameAs: [
                    "https://youtube.com/@kurnoolone?si=zeRP0RR5wl8KR6F3",
                    "https://instagram.com/kurnoolone",
                    "https://facebook.com/kurnoolone",
                  ],
                  contactPoint: [
                    {
                      "@type": "ContactPoint",
                      telephone: SUPPORT_CONTACT.primaryMobile.schema,
                      contactType: "customer support",
                      areaServed: "IN",
                      availableLanguage: ["English", "Telugu"],
                    },
                    {
                      "@type": "ContactPoint",
                      telephone: SUPPORT_CONTACT.secondMobile.schema,
                      contactType: "customer support",
                      areaServed: "IN",
                      availableLanguage: ["English", "Telugu"],
                    },
                    {
                      "@type": "ContactPoint",
                      telephone: SUPPORT_CONTACT.thirdMobile.schema,
                      contactType: "customer support",
                      areaServed: "IN",
                      availableLanguage: ["English", "Telugu"],
                    },
                  ],
                  address: {
                    "@type": "PostalAddress",
                    streetAddress: "44-72-A2, Cross Road 3, Prakash Nagar",
                    addressLocality: "Kurnool",
                    addressRegion: "Andhra Pradesh",
                    postalCode: "518004",
                    addressCountry: "IN",
                  },
                  geo: {
                    "@type": "GeoCoordinates",
                    latitude: 15.8281,
                    longitude: 78.0373,
                  },
                  areaServed: [
                    "Kurnool",
                    "Prakash Nagar",
                    "Nandyal Road",
                    "C Camp",
                    "Budhawarapet",
                    "Kallur",
                    "Joharapuram",
                    "Sampath Nagar",
                    "Gayatri Estate",
                    "Orvakal",
                  ],
                },
                {
                  "@type": "WebSite",
                  "@id": "https://kurnoolone.com/#website",
                  url: "https://kurnoolone.com",
                  name: "Kurnool One",
                  inLanguage: ["en-IN", "te-IN"],
                  publisher: { "@id": "https://kurnoolone.com/#organization" },
                  potentialAction: {
                    "@type": "SearchAction",
                    target: "https://kurnoolone.com/directory?q={search_term_string}",
                    "query-input": "required name=search_term_string",
                  },
                },
              ],
            }),
          }}
        />
      </head>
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
