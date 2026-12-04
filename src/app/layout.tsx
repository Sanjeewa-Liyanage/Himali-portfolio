import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

import AdminOverlay from "@/components/AdminOverlay";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Himali Thennakoon | Full Stack Developer",
    template: "%s | Himali Thennakoon"
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "Himali Thennakoon",
    "Himali M. Thennakoon",
    "QA Engineer",
    "Business Analyst",
    "The Maths Class", 
    "Full Stack Developer Sri Lanka",
    "Uva Wellassa University of Sri Lanka",
    "Esoft Metro College Jaela",
    "FOSS UWU",
    "Women in FOSS UWU",
    "CSI Dev Team"
  ],
  authors: [{ name: "Himali Thennakoon", url: SITE_URL }],
  creator: "Himali Thennakoon",
  publisher: "Himali Thennakoon",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    title: "Himali Thennakoon | Full Stack Developer",
    description: SITE_DESCRIPTION,
    siteName: SITE_NAME,
  },
  twitter: {
    card: "summary_large_image",
    title: "Himali Thennakoon | Full Stack Developer",
    description: SITE_DESCRIPTION,
  },
  alternates: {
    canonical: "/"
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  verification: {
    google: "ww4_nUKEpfUBEbA7Ca5gW4Y67TJfnfJv7xbm3w0ERtg",
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <AdminOverlay />
      </body>
    </html>
  );
}
