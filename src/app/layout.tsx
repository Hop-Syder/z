import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Alixco Luxe — Créations artisanales & personnalisation | Bénin",
    template: "%s | Alixco Luxe",
  },
  description:
    "Bijoux gravés, tableaux personnalisés, gravure d'objets d'art et créations sur mesure. Chaque création raconte votre histoire. Commandez depuis le Bénin, livrés partout en Afrique.",
  keywords: [
    "bijoux personnalisés Bénin", "gravure Cotonou", "tableau personnalisé",
    "cadeau personnalisé Afrique", "création artisanale", "Alixco Luxe",
    "bracelet gravé", "portrait sur toile",
    "livraison Cotonou", "livraison Lomé", "livraison Abidjan", "livraison Dakar",
    "livraison Niamey", "livraison Ouagadougou", "livraison Accra", "livraison Lagos",
    "cadeau personnalisé Afrique de l'Ouest", "boutique en ligne Bénin",
    "artisanat béninois", "livraison Afrique de l'Ouest et centrale",
  ],
  authors: [{ name: "Alixco Luxe" }],
  openGraph: {
    title: "Alixco Luxe — Votre imagination, notre savoir-faire",
    description:
      "Créations artisanales uniques : bijoux gravés, tableaux personnalisés, objets d'art. Commandez depuis le Bénin, livraison partout en Afrique.",
    type: "website",
    locale: "fr_FR",
    siteName: "Alixco Luxe",
  },
  twitter: {
    card: "summary_large_image",
    title: "Alixco Luxe — Créations artisanales personnalisées",
    description:
      "Bijoux gravés, tableaux personnalisés et créations sur mesure. Livraison au Bénin et en Afrique.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#EA580C",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
        <SonnerToaster position="top-center" richColors closeButton />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Store",
              name: "Alixco Luxe",
              slogan: "Votre imagination, notre savoir-faire.",
              description:
                "Créations artisanales : bijoux gravés, tableaux personnalisés, gravure d'objets d'art et créations sur mesure.",
              address: {
                "@type": "PostalAddress",
                addressLocality: "Cotonou",
                addressRegion: "Littoral",
                addressCountry: "BJ",
              },
              areaServed: [
                { "@type": "City", name: "Cotonou" },
                { "@type": "City", name: "Porto-Novo" },
                { "@type": "City", name: "Abomey-Calavi" },
                { "@type": "City", name: "Parakou" },
                { "@type": "City", name: "Lomé" },
                { "@type": "City", name: "Abidjan" },
                { "@type": "City", name: "Dakar" },
                { "@type": "City", name: "Niamey" },
                { "@type": "City", name: "Ouagadougou" },
                { "@type": "City", name: "Accra" },
                { "@type": "City", name: "Lagos" },
                { "@type": "City", name: "Bamako" },
                { "@type": "City", name: "Douala" },
                { "@type": "City", name: "Libreville" },
                { "@type": "Country", name: "Bénin" },
                { "@type": "Country", name: "Togo" },
                { "@type": "Country", name: "Côte d'Ivoire" },
                { "@type": "Country", name: "Sénégal" },
                { "@type": "Country", name: "Niger" },
                { "@type": "Country", name: "Burkina Faso" },
                { "@type": "Country", name: "Ghana" },
                { "@type": "Country", name: "Nigeria" },
                { "@type": "Country", name: "Mali" },
                { "@type": "Country", name: "Guinée" },
                { "@type": "Country", name: "Cameroun" },
                { "@type": "Country", name: "Gabon" },
              ],
              sameAs: ["https://www.facebook.com/AlixcoLuxe"],
              priceRange: "FCFA",
            }),
          }}
        />
      </body>
    </html>
  );
}
