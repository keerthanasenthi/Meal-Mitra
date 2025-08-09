import type { Metadata } from "next";
import "./globals.css";
import Navigation from "./components/Navigation";
import Footer from "./components/Footer";
import { AuthProvider } from "./contexts/AuthContext";
import { SettingsProvider } from "./contexts/SettingsContext";
import { NotificationProvider } from "./contexts/NotificationContext";
import NotificationWrapper from "./components/NotificationWrapper";

export const metadata: Metadata = {
  title: "Meal Mitra - AI-Powered Food Redistribution",
  description: "Connect food donors with those in need. Reduce food waste and fight hunger in your community.",
  keywords: "food redistribution, AI, food waste, hunger, donation, volunteer, NGO",
  authors: [{ name: "Meal Mitra Team" }],
  openGraph: {
    title: "Meal Mitra - AI-Powered Food Redistribution",
    description: "Connect food donors with those in need. Reduce food waste and fight hunger in your community.",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Zero Food Hero - AI-Powered Food Redistribution",
    description: "Connect surplus food with people who need it most. Powered by AI to reduce waste and fight hunger.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <AuthProvider>
          <SettingsProvider>
            <NotificationProvider>
              <NotificationWrapper>
                <Navigation />
                <main className="min-h-screen">
                  {children}
                </main>
                <Footer />
              </NotificationWrapper>
            </NotificationProvider>
          </SettingsProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
