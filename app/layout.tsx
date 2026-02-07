import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { DemoControls } from "@/components/DemoControls";
import ClientOnly from "@/components/ClientOnly";
import { SimulationIndicator } from "@/components/SimulationIndicator";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
    title: "Decivue",
    description: "Decision Intelligence for Non-Technical Teams",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body className={`min-h-screen bg-background font-sans antialiased text-foreground ${inter.className}`}>
                <ClientOnly>
                    <SimulationIndicator />
                </ClientOnly>
                <main className="container mx-auto p-4 md:p-8 pb-32">
                    {children}
                </main>
                <ClientOnly>
                    <DemoControls />
                </ClientOnly>
            </body>
        </html>
    );
}
