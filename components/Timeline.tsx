'use client';

import { HistoryEvent } from '@/lib/types';
import { Badge } from '@/components/ui/badge'; // Reuse or standardized badge
import { formatDistanceToNow } from 'date-fns';
import { Info, AlertTriangle, CheckCircle, Clock } from 'lucide-react';

interface TimelineProps {
    history: HistoryEvent[];
}

export function Timeline({ history }: TimelineProps) {
    // Sort history newest first
    const sortedHistory = [...history].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const getIcon = (type: HistoryEvent['type']) => {
        switch (type) {
            case 'created': return <CheckCircle className="w-4 h-4 text-emerald-500" />;
            case 'decay': return <Clock className="w-4 h-4 text-amber-500" />;
            case 'reviewed': return <CheckCircle className="w-4 h-4 text-primary" />;
            case 'dependency_fail': return <AlertTriangle className="w-4 h-4 text-destructive" />;
            case 'assumption_broken': return <AlertTriangle className="w-4 h-4 text-destructive" />;
            default: return <Info className="w-4 h-4 text-muted-foreground" />;
        }
    };

    return (
        <div className="relative border-l border-muted ml-3 space-y-6">
            {sortedHistory.map((item, idx) => (
                <div key={item.id} className="ml-6 relative">
                    <div className="absolute -left-[31px] top-1 bg-background p-1 rounded-full border border-muted shadow-sm">
                        {getIcon(item.type)}
                    </div>

                    <div className="flex flex-col space-y-1">
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold capitalize">{item.type.replace('_', ' ')}</span>
                            <span className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(item.date), { addSuffix: true })}</span>
                        </div>

                        <p className="text-sm text-foreground/80">{item.message}</p>

                        {item.reason && (
                            <div className="text-xs bg-muted/50 p-2 rounded text-muted-foreground border border-blue-500/10 dark:border-blue-400/10">
                                Why: {item.reason}
                            </div>
                        )}

                        {item.newConfidence !== undefined && (
                            <div className="flex items-center gap-1 text-xs">
                                Confidence:
                                <Badge variant={item.newConfidence < 50 ? 'destructive' : 'default'} className="h-4 px-1">
                                    {item.newConfidence}%
                                </Badge>
                            </div>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
}
