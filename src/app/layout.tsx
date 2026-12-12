import type { Metadata } from "next";
import { Inter, Source_Code_Pro } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const sourceCodePro = Source_Code_Pro({
  variable: "--font-source-code-pro",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "SIGSIR — Gestion des infractions routières",
    template: "%s · SIGSIR",
  },
  description:
    "Système Intelligent de Gestion et de Suivi des Infractions Routières — prototype éducatif.",
  applicationName: "SIGSIR",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Some browser extensions (for example CRX Launcher) inject attributes
    // such as crxlauncher=""/crxemulator="" into <html> before hydration.
    // Suppression is limited to this node; the application tree stays checked.
    <html
      lang="fr"
      className={`${inter.variable} ${sourceCodePro.variable} h-full`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-background text-foreground">
        <TooltipProvider delayDuration={200}>
          {children}
          <Toaster
            position="top-right"
            richColors
            closeButton
            toastOptions={{ className: "font-sans" }}
          />
        </TooltipProvider>
      </body>
    </html>
  );
}
