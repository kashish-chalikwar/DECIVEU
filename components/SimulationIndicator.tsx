'use client';

import { useStore } from "@/lib/store";
import { Clock, RotateCcw } from "lucide-react";

export function SimulationIndicator() {
    const { simulationDays, reset } = useStore();

    if (simulationDays <= 0) return null;

    return (
        <div className="fixed top-0 left-0 w-full z-[100] flex justify-center pointer-events-none">
            <div className="mt-2 bg-slate-900/90 backdrop-blur text-white px-4 py-1.5 rounded-full shadow-lg flex items-center gap-3 pointer-events-auto border border-white/10 animate-in slide-in-from-top-4 duration-300">
                <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-sky-400" />
                    <span className="font-mono font-bold tracking-wide text-sm">
                        Day {simulationDays}
                    </span>
                    <span className="text-xs text-slate-400 border-l border-slate-700 pl-2">
                        Future Simulation
                    </span>
                </div>

                <button
                    onClick={reset}
                    className="hover:bg-white/20 p-1 rounded-full transition-colors ml-1"
                    title="Reset Simulation"
                >
                    <RotateCcw className="w-3 h-3 text-slate-300 hover:text-white" />
                </button>
            </div>
        </div>
    );
}
