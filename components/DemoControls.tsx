'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button'; // Need button? We'll use HTML button for speed or create ui/button
import { FastForward, RefreshCw, Database, ChevronUp, ChevronDown } from 'lucide-react';
import { Decision } from '@/lib/types';
import { addWeeks, addMonths } from 'date-fns';

// Simple Button shim if not created yet (I haven't created ui/button yet)
function DemoBtn({ onClick, children, className }: any) {
    return <button onClick={onClick} className={`px-3 py-1 bg-secondary hover:bg-secondary/80 text-xs rounded border transition-colors ${className}`}>{children}</button>
}

export function DemoControls() {
    const { decisions, reset, updateDecision, addDecision, advanceTime } = useStore();
    const [isOpen, setIsOpen] = useState(false);

    const handleTimeTravel = (weeks: number) => {
        // "Time Travel" is tricky with static dates.
        // Hack: We "age" the decisions by moving their dates BACKWARDS.
        // This simulates "Time passed" without needing a global "System Time" Context (which is cleaner but harder to retro-fit).
        // So "Advance 1 Week" == "Subtract 1 Week from all dates".

        advanceTime(weeks * 7); // Track visual counter

        decisions.forEach(d => {
            const newUpdated = addWeeks(new Date(d.updatedAt), -weeks);
            const newCreated = addWeeks(new Date(d.createdAt), -weeks);

            // Also age assumptions
            const newAssumptions = d.assumptions.map(a => ({
                ...a,
                lastCheckedAt: addWeeks(new Date(a.lastCheckedAt), -weeks).toISOString()
            }));

            updateDecision(d.id, {
                updatedAt: newUpdated.toISOString(),
                createdAt: newCreated.toISOString(),
                assumptions: newAssumptions
            });
        });
        // alert removed
    };

    const seedData = () => {
        reset(); // Clear existing to prevent duplicates/confusion
        const now = new Date().toISOString();
        const demoDecisions: Decision[] = [
            {
                id: '1', title: 'Switch to Cloud Database', context: 'Moving from On-Prem to reduce maintenance.',
                userConfidence: 85, systemHealth: 85, state: 'Fresh',
                dependencies: [], conflicts: [],
                assumptions: [
                    { id: 'a1', text: 'Cost savings > 20%', status: 'valid', lastCheckedAt: now },
                    { id: 'a2', text: 'Migration takes < 2 weeks', status: 'valid', lastCheckedAt: now }
                ],
                createdAt: now, updatedAt: now, history: []
            },
            {
                id: '2', title: 'Hire Senior Frontend Dev', context: 'Needed for Q3 redesign.',
                userConfidence: 70, systemHealth: 70, state: 'Fresh',
                dependencies: [{ type: 'decision', sourceDecisionId: '1' }], conflicts: [],
                assumptions: [
                    { id: 'a3', text: 'Budget approved', status: 'valid', lastCheckedAt: now }
                ],
                createdAt: now, updatedAt: now, history: []
            }
        ];
        demoDecisions.forEach(d => addDecision(d));
    };

    if (!isOpen) {
        return (
            <div className="fixed bottom-4 right-4 z-50">
                <button onClick={() => setIsOpen(true)} className="bg-primary text-primary-foreground p-2 rounded-full shadow-lg hover:shadow-xl transition-all">
                    <FastForward className="w-5 h-5" />
                </button>
            </div>
        )
    }

    return (
        <Card className="fixed bottom-4 right-4 w-72 p-4 z-50 shadow-2xl border-primary/20 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-sm uppercase tracking-wider text-primary">Demo / God Mode</h3>
                <button onClick={() => setIsOpen(false)}><ChevronDown className="w-4 h-4" /></button>
            </div>

            <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                    <DemoBtn onClick={() => handleTimeTravel(1)}>+1 Week</DemoBtn>
                    <DemoBtn onClick={() => handleTimeTravel(4)}>+1 Month</DemoBtn>
                </div>

                <div className="h-px bg-border my-2" />

                <div className="grid grid-cols-2 gap-2">
                    <DemoBtn onClick={seedData} className="flex items-center gap-1 justify-center"><Database className="w-3 h-3" /> Seed Data</DemoBtn>
                    <DemoBtn onClick={reset} className="text-destructive hover:bg-destructive/10 flex items-center gap-1 justify-center"><RefreshCw className="w-3 h-3" /> Reset All</DemoBtn>
                </div>
            </div>
        </Card>
    );
}
