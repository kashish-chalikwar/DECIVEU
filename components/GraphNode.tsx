import React, { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Decision } from '@/lib/types';
import { calculateHealth, calculatePriority, calculateFragility } from '@/lib/intelligence';
import { AlertTriangle, CheckCircle, Clock } from 'lucide-react';

// We need to pass the full decision object or the necessary specific props
// For simplicity, let's assume 'data' contains the decision object
type DecisionNodeData = {
    decision: Decision;
    allDecisions: Decision[]; // Needed for context-aware health checks
};

const DecisionNode = ({ data }: NodeProps<any>) => {
    const { decision, allDecisions } = data as DecisionNodeData;

    // Calculate metrics on the fly (or pre-calculate in parent)
    const { score, state } = calculateHealth(decision, allDecisions);
    const { level: fragilityLevel } = calculateFragility(decision, allDecisions);

    // Color Logic
    let borderColor = 'border-slate-300';
    let bgColor = 'bg-white';

    if (state === 'Stable' || state === 'Fresh') {
        borderColor = 'border-emerald-400';
        bgColor = 'bg-emerald-50';
    } else if (state === 'At Risk') {
        borderColor = 'border-amber-400';
        bgColor = 'bg-amber-50';
    } else if (state === 'Stale' || state === 'Invalidated') {
        borderColor = 'border-rose-400';
        bgColor = 'bg-rose-50';
    }

    return (
        <div className={`px-4 py-3 shadow-md rounded-xl border-2 ${borderColor} ${bgColor} min-w-[200px] transition-all hover:scale-105`}>
            {/* Input Handle (Target) */}
            <Handle type="target" position={Position.Top} className="w-3 h-3 bg-slate-400" />

            <div className="flex flex-col gap-1">
                <div className="text-xs font-bold uppercase text-slate-500 tracking-wider">
                    {state}
                </div>
                <div className="font-bold text-slate-900 leading-tight">
                    {decision.title}
                </div>

                <div className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-200/50">
                    {/* Health Score */}
                    <div className={`text-xs font-bold ${score < 60 ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {Math.round(score)}% Health
                    </div>

                    {/* Fragility Badge */}
                    {fragilityLevel !== 'Low' && (
                        <div className={`flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full font-medium border ${fragilityLevel === 'High'
                                ? 'bg-rose-100 text-rose-700 border-rose-200'
                                : 'bg-amber-100 text-amber-700 border-amber-200'
                            }`}>
                            <AlertTriangle className="w-3 h-3" />
                            {fragilityLevel}
                        </div>
                    )}
                </div>
            </div>

            {/* Output Handle (Source) */}
            <Handle type="source" position={Position.Bottom} className="w-3 h-3 bg-slate-400" />
        </div>
    );
};

export default memo(DecisionNode);
