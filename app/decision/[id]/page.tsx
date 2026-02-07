'use client';

import { useState, useEffect } from 'react'; // React hooks
import { useParams, useRouter } from 'next/navigation'; // Next.js hooks
import { useStore } from "@/lib/store";
import { calculateHealth, calculatePriority } from "@/lib/intelligence";
import { Timeline } from "@/components/Timeline";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ArrowLeft, AlertTriangle, CheckCircle, Clock } from "lucide-react";
import Link from 'next/link';
import { v4 as uuidv4 } from 'uuid';

export default function DecisionDetailPage() {
    const params = useParams();
    const router = useRouter(); // Use router for back navigation if needed
    const { decisions, updateDecision } = useStore();

    // Handle Hydration mismatch by finding decision in useEffect or just render null if not found
    // Next.js App Router params are promise in future, but string in current 13/14 usually.
    // Actually params can be used directly for simple lookups.

    const id = params.id as string;
    const decision = decisions.find(d => d.id === id);

    const [reviewMode, setReviewMode] = useState(false);
    // Local state for assumptions checkbox during review
    const [tempAssumptions, setTempAssumptions] = useState<{ id: string, status: 'valid' | 'broken' | 'uncertain' }[]>([]);

    // Calculate Health
    const healthData = decision ? calculateHealth(decision, decisions) : null;

    if (!decision || !healthData) {
        return <div className="p-8">Decision found/loading...</div>;
    }

    const { score, state, reasons } = healthData;
    const { label: priorityLabel, color: priorityColor } = calculatePriority(decision);

    const startReview = () => {
        setTempAssumptions(decision.assumptions.map(a => ({ id: a.id, status: a.status })));
        setReviewMode(true);
    };

    const handleReviewSubmit = () => {
        // 1. Update Assumptions
        const updatedAssumptions = decision.assumptions.map(a => {
            const temp = tempAssumptions.find(t => t.id === a.id);
            return temp ? { ...a, status: temp.status, lastCheckedAt: new Date().toISOString() } : a;
        });

        // 2. Add History
        const newHistory = [
            {
                id: uuidv4(),
                date: new Date().toISOString(),
                type: 'reviewed' as const,
                message: 'Periodic Review Completed',
                reason: 'User manually verified assumptions',
                newConfidence: decision.userConfidence // Maintaining user confidence? Or does review boost it?
                // Actually, if we just verified, we typically Reset the "decay" clock (updatedAt)
            },
            ...decision.history
        ];

        updateDecision(decision.id, {
            assumptions: updatedAssumptions,
            history: newHistory,
            updatedAt: new Date().toISOString() // This resets Time Decay
        });
        setReviewMode(false);
    };

    const updateTempAssumption = (id: string, status: 'valid' | 'broken' | 'uncertain') => {
        setTempAssumptions(prev => prev.map(a => a.id === id ? { ...a, status } : a));
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8 pb-32">
            <Link href="/" className="inline-flex items-center text-muted-foreground hover:text-foreground">
                <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
            </Link>

            {/* Header */}
            <div className="flex justify-between items-start">
                <div className="space-y-2">
                    <div className="flex items-center gap-3">
                        <h1 className="text-3xl font-bold text-slate-900">{decision.title}</h1>
                        <Badge variant={state === 'Fresh' ? 'fresh' : state === 'Stable' ? 'stable' : state === 'At Risk' ? 'at_risk' : 'stale'}>
                            {state}
                        </Badge>
                    </div>
                    <p className="text-muted-foreground max-w-2xl">{decision.context}</p>
                </div>
                <div className="flex items-center gap-6">
                    <div className="text-right">
                        <div className="text-sm text-muted-foreground uppercase font-bold tracking-wider mb-1">Health</div>
                        <div className={`text-4xl font-bold ${score < 60 ? 'text-amber-500' : 'text-emerald-500'}`}>{Math.round(score)}%</div>
                    </div>
                    <div className="text-right border-l pl-6 border-slate-200">
                        <div className="text-sm text-muted-foreground uppercase font-bold tracking-wider mb-1">Urgency</div>
                        <div className={`text-lg font-bold flex items-center justify-end gap-2 ${priorityColor}`}>
                            <Clock className="w-5 h-5" />
                            {priorityLabel}
                        </div>
                    </div>
                    {decision.fragility && (
                        <div className="text-right border-l pl-6 border-slate-200 group relative">
                            <div className="text-sm text-muted-foreground uppercase font-bold tracking-wider mb-1">Fragility</div>
                            <div className={`text-lg font-bold flex items-center justify-end gap-2 ${decision.fragility.level === 'High' ? 'text-rose-600' : decision.fragility.level === 'Medium' ? 'text-amber-600' : 'text-emerald-600'}`}>
                                <AlertTriangle className="w-5 h-5" />
                                {decision.fragility.level}
                            </div>
                            {/* Hover Tooltip for Fragility Reasons */}
                            {decision.fragility.reasons.length > 0 && (
                                <div className="absolute top-full right-0 mt-2 w-64 p-3 bg-white border rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none group-hover:pointer-events-auto">
                                    <div className="text-xs font-semibold text-slate-900 mb-2">Structural Risks:</div>
                                    <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4 text-left">
                                        {decision.fragility.reasons.map((r, i) => (
                                            <li key={i}>{r}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Warnings / Reasons */}
            {reasons.length > 0 && (
                <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-lg text-amber-900 dark:text-amber-200 space-y-2">
                    <h3 className="font-semibold flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> Why is this flagged?</h3>
                    <ul className="list-disc pl-5 text-sm space-y-1">
                        {reasons.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Main Content (Left 2/3) */}
                <div className="md:col-span-2 space-y-8">

                    {/* Assumptions Check */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Assumption Validation</CardTitle>
                            <CardDescription>The foundation of this decision.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {reviewMode ? (
                                <div className="space-y-4">
                                    {tempAssumptions.map(ta => {
                                        const original = decision.assumptions.find(a => a.id === ta.id);
                                        return (
                                            <div key={ta.id} className="flex items-center justify-between p-3 border rounded">
                                                <span className="text-sm font-medium">{original?.text}</span>
                                                <div className="flex gap-2">
                                                    <Button size="sm" variant={ta.status === 'valid' ? 'default' : 'outline'} className={ta.status === 'valid' ? 'bg-emerald-600 hover:bg-emerald-700' : ''} onClick={() => updateTempAssumption(ta.id, 'valid')}>Valid</Button>
                                                    <Button size="sm" variant={ta.status === 'uncertain' ? 'secondary' : 'outline'} onClick={() => updateTempAssumption(ta.id, 'uncertain')}>Uncertain</Button>
                                                    <Button size="sm" variant={ta.status === 'broken' ? 'destructive' : 'outline'} onClick={() => updateTempAssumption(ta.id, 'broken')}>Broken</Button>
                                                </div>
                                            </div>
                                        )
                                    })}
                                    <div className="flex gap-2 justify-end pt-2">
                                        <Button variant="ghost" onClick={() => setReviewMode(false)}>Cancel</Button>
                                        <Button onClick={handleReviewSubmit}>Confirm Review</Button>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {decision.assumptions.map(a => (
                                        <div key={a.id} className="flex items-center justify-between p-2 rounded bg-muted/30">
                                            <span className="text-sm">{a.text}</span>
                                            <Badge variant={a.status === 'valid' ? 'outline' : 'destructive'} className="capitalize">
                                                {a.status}
                                            </Badge>
                                        </div>
                                    ))}
                                    <Button variant="outline" className="w-full mt-4" onClick={startReview}>
                                        <CheckCircle className="w-4 h-4 mr-2" /> Start Review Process
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Dependencies */}
                    {decision.dependencies.length > 0 && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Dependencies</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-2">
                                    {decision.dependencies.map((dep, idx) => {
                                        const sourceId = dep.sourceDecisionId;
                                        const parentDecision = decisions.find(d => d.id === sourceId);
                                        if (!parentDecision) return null;

                                        const parentHealth = calculateHealth(parentDecision, decisions);

                                        // Assumption logic
                                        let assumptionText = null;
                                        if (dep.type === 'assumption' && dep.assumptionId) {
                                            const a = parentDecision.assumptions.find(a => a.id === dep.assumptionId);
                                            assumptionText = a ? a.text : 'Unknown Assumption';
                                        }

                                        return (
                                            <Link href={`/decision/${parentDecision.id}`} key={`${sourceId}-${idx}`}>
                                                <div className="flex items-center justify-between p-3 border rounded hover:bg-muted/50 transition-colors mb-2">
                                                    <div>
                                                        <div className="font-medium flex items-center gap-2">
                                                            {parentDecision.title}
                                                            {dep.type === 'assumption' && (
                                                                <span className="text-xs bg-secondary px-1.5 py-0.5 rounded text-secondary-foreground font-normal">Assumption</span>
                                                            )}
                                                        </div>
                                                        {dep.type === 'assumption' && assumptionText && (
                                                            <div className="text-xs text-muted-foreground mt-0.5 pl-2 border-l-2 border-muted">
                                                                ↳ "{assumptionText}"
                                                            </div>
                                                        )}
                                                        <div className="text-xs text-muted-foreground mt-0.5">Owner: {parentDecision.id}</div>
                                                    </div>
                                                    <Badge variant={parentHealth.state === 'At Risk' || parentHealth.state === 'Stale' ? 'destructive' : 'outline'}>
                                                        {parentHealth.state}
                                                    </Badge>
                                                </div>
                                            </Link>
                                        )
                                    })}
                                </div>
                            </CardContent>
                        </Card>
                    )}

                </div>

                {/* Sidebar (Right 1/3) */}
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>History</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Timeline history={decision.history} />
                        </CardContent>
                    </Card>

                    <div className="text-xs text-muted-foreground">
                        ID: {decision.id}<br />
                        Created: {new Date(decision.createdAt).toLocaleDateString()}
                    </div>
                </div>
            </div>
        </div>
    );
}
