'use client';

import Link from 'next/link';
import { useStore } from "@/lib/store";
import { CriticalRadar } from '@/components/CriticalRadar';
import { DecisionCard } from '@/components/DecisionCard';
import ClientOnly from '@/components/ClientOnly';
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default function Home() {
    const { decisions } = useStore();

    return (
        <div className="flex flex-col space-y-8">
            {/* Header */}
            <div className="flex justify-between items-center bg-card p-6 rounded-lg border shadow-sm">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">My Decisions</h1>
                    <p className="text-muted-foreground mt-1">Track and review your key choices.</p>
                </div>
                <Link href="/create">
                    <Button size="lg" className="gap-2 shadow-sm">
                        <Plus className="w-5 h-5" /> New Decision
                    </Button>
                </Link>
            </div>

            <main className="space-y-8">
                {/* Critical Radar */}
                {decisions.length > 0 && (
                    <ClientOnly>
                        <CriticalRadar />
                    </ClientOnly>
                )}

                {/* List */}
                <ClientOnly>
                    <section className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-2xl font-bold text-foreground tracking-tight">Active Decisions</h2>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {decisions.map(decision => (
                                <DecisionCard key={decision.id} decision={decision} />
                            ))}
                            {decisions.length === 0 && (
                                <div className="col-span-full text-center py-12 text-muted-foreground bg-muted/30 rounded-lg border border-dashed text-lg">
                                    No decisions tracked yet. Capture your first one!
                                </div>
                            )}
                        </div>
                    </section>
                </ClientOnly>
            </main>
        </div>
    );
}
