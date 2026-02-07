'use client';

import Link from 'next/link';
import { Decision } from "@/lib/types";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store"; // We need store to calculate health? No, passed via props usually, but we need ALL decisions for dependency check.
import { calculateHealth, calculatePriority } from "@/lib/intelligence";
import { ArrowRight, AlertTriangle, CheckCircle, Clock, Trash2 } from "lucide-react";

interface DecisionCardProps {
    decision: Decision;
    compact?: boolean;
}

export function DecisionCard({ decision, compact = false }: DecisionCardProps) {
    const { decisions, deleteDecision } = useStore(); // Get all decisions for context
    const { score, state, reasons } = calculateHealth(decision, decisions);
    const { label: priorityLabel, color: priorityColor } = calculatePriority(decision);

    const handleDelete = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (confirm('Are you sure you want to delete this decision?')) {
            deleteDecision(decision.id);
        }
    };

    const stateVariantMap = {
        'Fresh': 'fresh',
        'Stable': 'stable',
        'At Risk': 'at_risk',
        'Stale': 'stale',
        'Invalidated': 'destructive',
    } as const;

    return (
        <Link href={`/decision/${decision.id}`}>
            <Card className="h-full cursor-pointer hover:bg-muted/50 transition-colors">
                <CardHeader className={compact ? "p-4 pb-2" : "p-6"}>
                    <div className="flex justify-between items-start gap-4">
                        <div className="space-y-1">
                            <CardTitle className={compact ? "text-lg" : "text-xl"}>{decision.title}</CardTitle>
                            {!compact && <CardDescription className="line-clamp-2">{decision.context}</CardDescription>}
                        </div>
                        <div className="flex flex-col items-end gap-2">
                            <Badge variant={stateVariantMap[state] || 'default'}>
                                {state}
                            </Badge>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 text-muted-foreground hover:text-destructive absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={handleDelete}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className={compact ? "p-4 pt-0" : "p-6 pt-0"}>
                    <div className="flex items-center gap-4 mt-2">
                        <div className="flex flex-col">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Health</span>
                            <span className={`text-2xl font-bold ${score < 40 ? 'text-red-500' :
                                score < 70 ? 'text-amber-500' :
                                    'text-emerald-500'
                                }`}>
                                {Math.round(score)}%
                            </span>
                        </div>
                        <div className="flex flex-col">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Confidence</span>
                            <span className="text-sm font-medium">{decision.userConfidence}%</span>
                        </div>
                        {decision.fragility && (
                            <div className="flex flex-col group relative">
                                <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Fragility</span>
                                <span className={`text-sm font-medium ${decision.fragility.level === 'High' ? 'text-rose-600' : decision.fragility.level === 'Medium' ? 'text-amber-600' : 'text-emerald-500'
                                    }`}>
                                    {decision.fragility.level}
                                </span>
                                {/* Tooltip for reasons */}
                                {decision.fragility.reasons.length > 0 && (
                                    <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-48 p-2 bg-popover border text-popover-foreground rounded shadow-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 text-xs">
                                        <div className="font-semibold mb-1">structural risks:</div>
                                        <ul className="list-disc pl-3">
                                            {decision.fragility.reasons.map((r, i) => (
                                                <li key={i}>{r}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Cost of Delay / Priority Indicator */}
                    <div className={`mt-3 text-xs font-medium flex items-center gap-1.5 ${priorityColor}`}>
                        <Clock className="w-3 h-3" />
                        {priorityLabel}
                    </div>

                    {/* Explicit "Why" Reason (First one only) */}
                    {reasons.length > 0 && (
                        <div className="mt-4 p-2 bg-muted/50 rounded text-xs text-muted-foreground flex items-start gap-2">
                            <AlertTriangle className="w-3 h-3 mt-0.5 text-amber-500 shrink-0" />
                            <span>{reasons[0]} {reasons.length > 1 && `(+${reasons.length - 1} more)`}</span>
                        </div>
                    )}
                </CardContent>
            </Card>
        </Link>
    );
}
