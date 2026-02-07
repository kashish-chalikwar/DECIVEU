// Update check: CriticalRadar delegates logic to calculateHealth, which is already updated. No changes needed.

import { useStore } from "@/lib/store";
import { calculateHealth, calculatePriority } from "@/lib/intelligence";
import { DecisionCard } from "./DecisionCard";
import { AlertTriangle } from "lucide-react";

export function CriticalRadar() {
    const { decisions } = useStore();

    if (!decisions) return null; // Safety check

    // Filter for Critical items
    const criticalItems = decisions.filter(d => {
        const { state } = calculateHealth(d, decisions);
        return state === 'At Risk' || state === 'Stale';
    }).sort((a, b) => {
        // Sort by HIGHEST Priority Score first (Health Risk * Cost Multiplier)
        const priorityA = calculatePriority(a).score;
        const priorityB = calculatePriority(b).score;
        return priorityB - priorityA;
    });

    if (criticalItems.length === 0) return null;

    return (
        <section className="space-y-4">
            <div className="flex items-center gap-2 text-amber-500">
                <AlertTriangle className="w-5 h-5 fill-amber-500/10" />
                <h2 className="text-lg font-semibold tracking-tight text-foreground">Critical Focus Radar</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {criticalItems.map(decision => (
                    <DecisionCard key={decision.id} decision={decision} compact />
                ))}
            </div>
        </section>
    );
}
