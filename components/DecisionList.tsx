'use client';

import { useStore } from "@/lib/store";
import { DecisionCard } from "./DecisionCard";
import { Plus } from "lucide-react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";

export function DecisionList() {
    const { decisions } = useStore();

    if (decisions.length === 0) {
        return (
            <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground space-y-4">
                    <p>No decisions tracked yet.</p>
                    <Link
                        href="/create"
                        className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90"
                    >
                        <Plus className="w-4 h-4" /> Start Tracking
                    </Link>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {decisions.map(decision => (
                <DecisionCard key={decision.id} decision={decision} />
            ))}
        </div>
    );
}
