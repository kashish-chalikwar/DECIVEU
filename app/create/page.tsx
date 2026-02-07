'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation'; // Correct import for App Router
import { useStore } from "@/lib/store";
import { Decision, DependencyItem } from "@/lib/types"; // Import new type
import { Input, Textarea, Label, Slider } from "@/components/ui/form-elements";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Plus, X, ArrowLeft } from "lucide-react";
import { v4 as uuidv4 } from 'uuid';
import Link from 'next/link';

export default function CreatePage() {
    const router = useRouter();
    const { addDecision, decisions } = useStore();

    const [title, setTitle] = useState('');
    const [context, setContext] = useState('');
    const [confidence, setConfidence] = useState([80]); // Slider uses array
    const [assumptions, setAssumptions] = useState<{ id: string, text: string }[]>([{ id: '1', text: '' }]);

    // Updated State for Granular Dependencies
    const [dependencies, setDependencies] = useState<DependencyItem[]>([]);
    // UI State to keep dependency sections open/configured even if no actual dependencies selected yet
    const [uiModes, setUiModes] = useState<Record<string, 'decision' | 'assumption'>>({});

    // Cost of Delay State (Default to low)
    const [costOfDelay, setCostOfDelay] = useState<'low' | 'medium' | 'high'>('low');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const newDecision: Decision = {
            id: uuidv4(),
            title,
            context,
            userConfidence: confidence[0],
            systemHealth: confidence[0], // Start same as user
            state: 'Fresh',
            costOfDelay, // Pass the costOfDelay
            dependencies, // Now DependencyItem[]
            conflicts: [],
            assumptions: assumptions.filter(a => a.text.trim() !== '').map(a => ({
                id: uuidv4(),
                text: a.text,
                status: 'valid',
                lastCheckedAt: new Date().toISOString()
            })),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            lastReviewedAt: new Date().toISOString(), // Initial review
            history: [
                {
                    id: uuidv4(),
                    date: new Date().toISOString(),
                    type: 'created',
                    message: 'Decision recorded',
                    newConfidence: confidence[0]
                }
            ]
        };

        addDecision(newDecision);
        router.push('/');
    };

    const addAssumption = () => setAssumptions([...assumptions, { id: uuidv4(), text: '' }]);
    const removeAssumption = (idx: number) => setAssumptions(assumptions.filter((_, i) => i !== idx));
    const updateAssumption = (idx: number, text: string) => {
        const newAssumptions = [...assumptions];
        newAssumptions[idx].text = text;
        setAssumptions(newAssumptions);
    };

    // Dependency Logic
    const toggleDecisionDependency = (decisionId: string) => {
        if (uiModes[decisionId]) {
            // Uncheck: clear UI mode and remove ALL dependencies for this decision
            const newModes = { ...uiModes };
            delete newModes[decisionId];
            setUiModes(newModes);
            setDependencies(dependencies.filter(d => d.sourceDecisionId !== decisionId));
        } else {
            // Check: set default 'decision' mode and add 'decision' dependency
            setUiModes({ ...uiModes, [decisionId]: 'decision' });
            setDependencies([...dependencies, { type: 'decision', sourceDecisionId: decisionId }]);
        }
    };

    const switchToAssumptionMode = (decisionId: string) => {
        setUiModes({ ...uiModes, [decisionId]: 'assumption' });
        // Remove 'decision' type dependency, leaving clean slate for assumptions
        setDependencies(prev => prev.filter(d => !(d.sourceDecisionId === decisionId && d.type === 'decision')));
    };

    const switchToDecisionMode = (decisionId: string) => {
        setUiModes({ ...uiModes, [decisionId]: 'decision' });
        // Clear assumptions, set 'decision' type
        setDependencies(prev => [
            ...prev.filter(d => d.sourceDecisionId !== decisionId),
            { type: 'decision', sourceDecisionId: decisionId }
        ]);
    };

    const toggleAssumptionDependency = (decisionId: string, assumptionId: string) => {
        const exists = dependencies.some(d => d.sourceDecisionId === decisionId && d.assumptionId === assumptionId);

        if (exists) {
            setDependencies(prev => prev.filter(d => !(d.sourceDecisionId === decisionId && d.assumptionId === assumptionId)));
        } else {
            // Ensure we don't have 'decision' type for this source
            const cleanPrev = dependencies.filter(d => !(d.sourceDecisionId === decisionId && d.type === 'decision'));
            setDependencies([...cleanPrev, { type: 'assumption', sourceDecisionId: decisionId, assumptionId }]);
        }
    };



    return (
        <div className="max-w-4xl mx-auto space-y-8 pb-32 pt-10 px-4">
            <div className="flex items-center gap-4 mb-2">
                <Link href="/" className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors">
                    <ArrowLeft className="w-4 h-4 mr-1" /> Back
                </Link>
            </div>

            <div className="space-y-2 mb-8">
                <h1 className="text-3xl font-bold tracking-tight">Record New Decision</h1>
                <p className="text-muted-foreground">Capture the context and reasoning clearly.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
                {/* Core Details Section */}
                <Card>
                    <CardHeader>
                        <CardTitle>Core Details</CardTitle>
                        <CardDescription>What are we deciding?</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-3">
                            <Label htmlFor="title" className="text-base text-slate-700">Decision Statement</Label>
                            <Input
                                id="title"
                                placeholder="e.g. We will proceed with Vendor A..."
                                value={title}
                                onChange={e => setTitle(e.target.value)}
                                required
                                className="text-lg font-medium"
                            />
                        </div>

                        <div className="space-y-3">
                            <Label htmlFor="context" className="text-base text-slate-700">Context & Reasoning</Label>
                            <Textarea
                                id="context"
                                placeholder="Why are we making this decision now? What alternatives were rejected?"
                                value={context}
                                onChange={e => setContext(e.target.value)}
                                required
                                className="text-base leading-relaxed"
                            />
                        </div>
                    </CardContent>
                </Card>

                {/* Confidence Section */}
                <Card>
                    <CardHeader>
                        <CardTitle>Confidence & Reasoning</CardTitle>
                        <CardDescription>How confident are you right now? (0-100)</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-8">
                        <div className="space-y-4 p-4 rounded-lg border">
                            <div className="flex justify-between items-end">
                                <Label className="text-base text-slate-700">Initial Confidence</Label>
                                <span className={`text-3xl font-bold ${confidence[0] > 70 ? 'text-emerald-500' : 'text-amber-500'}`}>
                                    {confidence[0]}%
                                </span>
                            </div>
                            <Slider
                                value={confidence}
                                onValueChange={setConfidence}
                                max={100}
                                step={1}
                                className="py-4"
                            />
                            <div className="flex justify-between text-xs text-muted-foreground px-1">
                                <span>Uncertain</span>
                                <span>Confident</span>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <Label className="text-base text-slate-700">Key Assumptions (The "Why")</Label>
                            <div className="space-y-3">
                                {assumptions.map((assumption, idx) => (
                                    <div key={assumption.id} className="flex gap-3 group">
                                        <Input
                                            placeholder="e.g. Budget gets approved by Q1"
                                            value={assumption.text}
                                            onChange={e => updateAssumption(idx, e.target.value)}
                                            className="bg-slate-50 border-transparent hover:bg-white hover:border-slate-200 focus:bg-white transition-all text-slate-900"
                                        />
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => removeAssumption(idx)}
                                            className="text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl"
                                        >
                                            <X className="w-5 h-5" />
                                        </Button>
                                    </div>
                                ))}
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={addAssumption}
                                    className="w-full rounded-xl border-dashed border-slate-300 text-slate-500 hover:text-sky-600 hover:border-sky-300 hover:bg-sky-50 py-6"
                                >
                                    <Plus className="w-5 h-5 mr-2" /> Add Assumption
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Cost of Delay Section */}
                <Card>
                    <CardHeader>
                        <CardTitle>Cost of Delay</CardTitle>
                        <CardDescription>If we delay reviewing this, what is the impact?</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {[
                                { value: 'low', label: 'Low', desc: 'Worth revisiting when convenient.', color: 'bg-slate-100 text-slate-600 border-slate-200' },
                                { value: 'medium', label: 'Medium', desc: 'This decision may need review soon.', color: 'bg-amber-50 text-amber-700 border-amber-200' },
                                { value: 'high', label: 'High', desc: 'Delaying review may increase impact.', color: 'bg-rose-50 text-rose-700 border-rose-200' }
                            ].map((option) => (
                                <label key={option.value} className={`relative flex flex-col p-6 rounded-2xl border-2 cursor-pointer transition-all hover:scale-[1.02] ${costOfDelay === option.value ? option.color + ' border-current shadow-md' : 'border-transparent bg-slate-50 text-slate-500 hover:bg-slate-100'}`}>
                                    <input
                                        type="radio"
                                        name="costOfDelay"
                                        value={option.value}
                                        checked={costOfDelay === option.value}
                                        onChange={(e) => setCostOfDelay(e.target.value as 'low' | 'medium' | 'high')}
                                        className="hidden"
                                    />
                                    <span className="text-lg font-bold mb-2">{option.label}</span>
                                    <span className="text-sm opacity-90 leading-relaxed">{option.desc}</span>
                                    {costOfDelay === option.value && (
                                        <div className="absolute top-4 right-4 animate-in fade-in zoom-in">
                                            <div className="w-3 h-3 rounded-full bg-current" />
                                        </div>
                                    )}
                                </label>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                {decisions.length > 0 && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Dependencies</CardTitle>
                            <CardDescription>Select dependencies (Entire Decision OR Specific Assumptions)</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {decisions.map(d => {
                                    const mode = uiModes[d.id];
                                    const isActive = !!mode;

                                    return (
                                        <div key={d.id} className={`border rounded-2xl p-5 transition-all duration-300 ${isActive ? 'border-sky-200 bg-sky-50/50' : 'border-slate-100 hover:border-slate-200'}`}>
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    <input
                                                        type="checkbox"
                                                        checked={isActive}
                                                        onChange={() => toggleDecisionDependency(d.id)}
                                                        className="w-5 h-5 text-sky-600 rounded-md border-slate-300 focus:ring-sky-500"
                                                    />
                                                    <div>
                                                        <div className="font-semibold text-slate-800">{d.title}</div>
                                                        <div className="text-sm text-slate-500">{d.state}</div>
                                                    </div>
                                                </div>
                                            </div>

                                            {isActive && (
                                                <div className="mt-4 ml-8 space-y-4">
                                                    <div className="flex items-center gap-6 text-sm">
                                                        <label className="flex items-center gap-2 cursor-pointer group">
                                                            <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${mode === 'decision' ? 'border-sky-600' : 'border-slate-300 group-hover:border-sky-400'}`}>
                                                                {mode === 'decision' && <div className="w-2 h-2 bg-sky-600 rounded-full" />}
                                                            </div>
                                                            <input
                                                                type="radio"
                                                                name={`dep-mode-${d.id}`}
                                                                checked={mode === 'decision'}
                                                                onChange={() => switchToDecisionMode(d.id)}
                                                                className="hidden"
                                                            />
                                                            <span className={mode === 'decision' ? 'text-sky-700 font-medium' : 'text-slate-600'}>Entire Decision</span>
                                                        </label>
                                                        <label className="flex items-center gap-2 cursor-pointer group">
                                                            <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${mode === 'assumption' ? 'border-sky-600' : 'border-slate-300 group-hover:border-sky-400'}`}>
                                                                {mode === 'assumption' && <div className="w-2 h-2 bg-sky-600 rounded-full" />}
                                                            </div>
                                                            <input
                                                                type="radio"
                                                                name={`dep-mode-${d.id}`}
                                                                checked={mode === 'assumption'}
                                                                onChange={() => switchToAssumptionMode(d.id)}
                                                                className="hidden"
                                                            />
                                                            <span className={mode === 'assumption' ? 'text-sky-700 font-medium' : 'text-slate-600'}>Specific Assumptions</span>
                                                        </label>
                                                    </div>

                                                    {mode === 'assumption' && (
                                                        <div className="pl-4 border-l-2 border-sky-200/50 space-y-2">
                                                            {d.assumptions.length === 0 ? (
                                                                <span className="text-sm text-slate-400 italic">No assumptions available.</span>
                                                            ) : (
                                                                d.assumptions.map(a => (
                                                                    <label key={a.id} className="flex items-start gap-3 cursor-pointer text-sm hover:text-sky-700 text-slate-600 transition-colors p-1 rounded-lg hover:bg-sky-100/50">
                                                                        <input
                                                                            type="checkbox"
                                                                            checked={dependencies.some(dep => dep.assumptionId === a.id)}
                                                                            onChange={() => toggleAssumptionDependency(d.id, a.id)}
                                                                            className="mt-0.5 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                                                                        />
                                                                        <span className="leading-relaxed">{a.text}</span>
                                                                    </label>
                                                                ))
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </CardContent>
                    </Card>
                )}

                <div className="flex justify-end gap-4 pt-4">
                    <Button type="button" variant="secondary" onClick={() => router.push('/')}>Cancel</Button>
                    <Button type="submit">Record Decision</Button>
                </div>
            </form>
        </div>
    );
}
