import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { Decision } from './types';
import { calculateHealth, calculateFragility } from './intelligence';

// Helper to cascade updates (Convergence Loop)
const recalculateAll = (decisions: Decision[]): Decision[] => {
    let current = [...decisions];
    // Run 2 passes to ensure dependency chains (A->B->C) propagate state changes if needed.
    // (traceDefect handles most, but 'Invalidated' state propagation needs this)
    for (let i = 0; i < 2; i++) {
        current = current.map((d: Decision) => {
            const { score, state, reasons } = calculateHealth(d, current);
            return {
                ...d,
                systemHealth: score,
                state,
                reasons: reasons as any,
                fragility: calculateFragility(d, current)
            };
        });
    }
    return current;
};

interface StoreState {
    decisions: Decision[];
    addDecision: (decision: Decision) => void;
    updateDecision: (id: string, updates: Partial<Decision>) => void;
    deleteDecision: (id: string) => void;
    reviewDecision: (id: string) => void;
    simulationDays: number;
    advanceTime: (days: number) => void;
    // For demo:
    reset: () => void;
}

export const useStore = create<StoreState>()(
    persist(
        (set) => ({
            decisions: [],
            simulationDays: 0,
            advanceTime: (days: number) => set((state) => ({ simulationDays: state.simulationDays + days })),
            addDecision: (decision: Decision) => set((state: StoreState) => {
                if (state.decisions.some(d => d.id === decision.id)) {
                    console.warn(`Duplicate decision ID detected: ${decision.id}. Skipping add.`);
                    return {};
                }
                const withNew = [decision, ...state.decisions];
                return { decisions: recalculateAll(withNew) };
            }),
            updateDecision: (id: string, updates: Partial<Decision>) => set((state: StoreState) => {
                const updated = state.decisions.map((d: Decision) =>
                    d.id === id ? { ...d, ...updates, updatedAt: new Date().toISOString() } : d
                );
                return { decisions: recalculateAll(updated) };
            }),
            deleteDecision: (id: string) => set((state: StoreState) => ({
                decisions: recalculateAll(state.decisions.filter((d: Decision) => d.id !== id)),
            })),
            reviewDecision: (id: string) => set((state: StoreState) => {
                const updated = state.decisions.map((d: Decision) =>
                    d.id === id ? { ...d, lastReviewedAt: new Date().toISOString() } : d
                );
                return { decisions: recalculateAll(updated) };
            }),
            reset: () => set({ decisions: [], simulationDays: 0 }),
        }),
        {
            name: 'decivue-storage',
            storage: createJSONStorage(() => {
                if (typeof window !== 'undefined') return window.localStorage;
                return {
                    getItem: () => null,
                    setItem: () => { },
                    removeItem: () => { },
                };
            }),
            skipHydration: true,
        }
    )
);
