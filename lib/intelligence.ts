import { Decision, DecisionState, HealthResult, Assumption } from './types';
import { differenceInDays, differenceInWeeks } from 'date-fns';

const DECAY_PER_WEEK = 5;
const ASSUMPTION_AGE_LIMIT_DAYS = 30;
const ASSUMPTION_AGE_PENALTY = 10;
const UNCERTAIN_ASSUMPTION_PENALTY = 15;
const DEPENDENCY_RISK_PENALTY = 25;
const DEPENDENCY_FAIL_PENALTY = 50; // Critical

export function calculateHealth(
    decision: Decision,
    allDecisions: Decision[]
): HealthResult {
    // 1. Base Score: Cap at 85 to prevent "eternal green", or use user confidence if lower.
    let score = Math.min(decision.userConfidence, 85);
    const reasons: string[] = [];
    const now = new Date();

    // 2. Time Decay (Review)
    // "Stops passive decay for 14 days"
    const lastReviewed = decision.lastReviewedAt ? new Date(decision.lastReviewedAt) : new Date(decision.updatedAt);
    const daysSinceReview = differenceInDays(now, lastReviewed);

    if (daysSinceReview > 14) {
        // -1 health point per week after buffer
        const weeksOver = Math.floor((daysSinceReview - 14) / 7);
        if (weeksOver > 0) {
            const decay = weeksOver * 1;
            score -= decay;
            // Insight: "This decision has not been reviewed in X days."
            reasons.push(`No review in ${daysSinceReview} days (-${decay})`);
        }
    }

    // 3. Assumption Checks & Instability
    // Valid: 0, Uncertain: -5, Broken: -15
    // Not reviewed >30d: -3, >60d: -6
    let brokenAssumptions = 0;

    decision.assumptions.forEach(a => {
        if (a.status === 'uncertain') {
            score -= 5;
            reasons.push(`Assumption uncertain: '${a.text}'`);
        }
        if (a.status === 'broken') {
            score -= 15;
            brokenAssumptions++;
            reasons.push(`Assumption broken: '${a.text}'`);
        }

        const ageDays = differenceInDays(now, new Date(a.lastCheckedAt));
        if (ageDays > 60) {
            score -= 6;
            reasons.push(`Assumption '${a.text}' old (>60d)`);
        } else if (ageDays > 30) {
            score -= 3;
            reasons.push(`Assumption '${a.text}' old (>30d)`);
        }
    });

    // 4. Drift / Informal Override Signals (Implicit)
    // Frequent revisions (e.g., >3 updates in 30 days)
    if (decision.history) {
        const recentUpdates = decision.history.filter(h =>
            h.type === 'updated' && differenceInDays(now, new Date(h.date)) <= 30
        );
        if (recentUpdates.length >= 3) {
            score -= 5;
            reasons.push(`Stability drift: Revised ${recentUpdates.length} times in 30 days`);
        }
    }

    // 5. Conflict Signals
    // Newer decisions contradict earlier ones (Passive detection via conflicts array)
    if (decision.conflicts && decision.conflicts.length > 0) {
        decision.conflicts.forEach(conflictId => {
            const conflict = allDecisions.find(d => d.id === conflictId);
            // If conflict exists (and perhaps is not Invalidated itself?), penalize.
            if (conflict && conflict.state !== 'Invalidated') {
                score -= 5;
                reasons.push(`Conflicts with active decision '${conflict.title}'`);
            }
        });
    }

    // 6. Dependency Propagation (Radioactive Decay)
    // Schedule: Distance 1 (Direct), 2 (Indirect), 3, 4+
    const PENALTY_SCHEDULE = {
        HIGH: [0, 20, 7, 4, 2],    // Index = Distance. Dist 1 = 20
        MEDIUM: [0, 7, 4, 2, 1]    // Dist 1 = 7
    };

    const visited = new Set<string>();
    visited.add(decision.id); // Don't loop back to self

    // Helper to find upstream root cause
    function traceDefect(targetId: string, currentDepth: number, path: string[]): { severity: 'HIGH' | 'MEDIUM', depth: number, reason: string } | null {
        if (visited.has(targetId)) return null; // Cycle detected
        visited.add(targetId);

        const target = allDecisions.find(d => d.id === targetId);
        if (!target) return null;

        // 1. Check Local Defects (Assumptions)
        for (const a of target.assumptions) {
            if (a.status === 'broken') {
                return { severity: 'HIGH', depth: currentDepth, reason: `Assumption '${a.text}' in '${target.title}' is Broken` };
            }
            if (a.status === 'uncertain') {
                return { severity: 'MEDIUM', depth: currentDepth, reason: `Assumption '${a.text}' in '${target.title}' is Uncertain` };
            }
        }

        // 2. Check State (if manually invalidated)
        if (target.state === 'Invalidated') {
            return { severity: 'HIGH', depth: currentDepth, reason: `Decision '${target.title}' is Invalidated` };
        }

        // 3. Recurse Upstream
        for (const dep of target.dependencies) {
            const result = traceDefect(dep.sourceDecisionId, currentDepth + 1, [...path, target.title]);
            if (result) return result;
        }

        return null; // Clean
    }

    for (const dep of decision.dependencies) {
        // Strict Dependency Rule:
        // 1. If it's an Assumption Dependency, ONLY check that specific assumption.
        // 2. If it's a Whole Decision Dependency, check that decision's health and trace upstream.

        if (dep.type === 'assumption' && dep.assumptionId) {
            const parent = allDecisions.find(d => d.id === dep.sourceDecisionId);
            if (parent) {
                const targetA = parent.assumptions.find(a => a.id === dep.assumptionId);
                if (targetA?.status === 'broken') {
                    score -= 20; // Direct Explicit Link = High Impact
                    reasons.push(`Direct Assumption '${targetA.text}' in '${parent.title}' is Broken`);
                } else if (targetA?.status === 'uncertain') {
                    score -= 7;
                    reasons.push(`Direct Assumption '${targetA.text}' in '${parent.title}' is Uncertain`);
                }
            }
            continue;
        }

        // --- Whole Decision Dependency Logic ---
        visited.clear();
        visited.add(decision.id);

        const defect = traceDefect(dep.sourceDecisionId, 1, []);

        if (defect) {
            const distance = Math.min(defect.depth, 4); // Cap at 4
            const penalty = PENALTY_SCHEDULE[defect.severity][distance] || 1;

            score -= penalty;

            // Explainability: "Indirectly impacted by [Root Decision] (Reason)"
            if (distance === 1) {
                reasons.push(`${defect.reason} (Direct Dependency -${penalty})`);
            } else {
                reasons.push(`Indirect impact: ${defect.reason} (Distance ${distance}, -${penalty})`);
            }
        }
    }

    // Clamp Score
    score = Math.max(0, Math.min(100, score));

    // 7. Status Mapping
    // 80–100 Fresh, 60–79 Stable, 35–59 At Risk, <35 Stale, 0 Invalidated
    let state: DecisionState = 'Stale';

    if (score >= 80) {
        state = 'Fresh';
    } else if (score >= 60) {
        state = 'Stable';
    } else if (score >= 35) {
        state = 'At Risk';
    } else {
        state = 'Stale';
    }

    // Override if score is 0 implies Invalidated? 
    if (score === 0) {
        state = 'Invalidated';
    }

    return { score, state, reasons };
}

export function calculatePriority(decision: Decision): { score: number, label: string, color: string } {
    const risk = 100 - decision.systemHealth;
    let multiplier = 1;
    let label = 'Natural Pace';
    let color = 'text-slate-500';

    switch (decision.costOfDelay) {
        case 'high':
            multiplier = 2;
            label = 'High Impact';
            color = 'text-rose-600';
            break;
        case 'medium':
            multiplier = 1.5;
            label = 'Review Soon';
            color = 'text-amber-600';
            break;
        case 'low':
        default:
            multiplier = 1;
            label = 'Worth Revisiting';
            color = 'text-slate-500';
            break;
    }

    // Raw priority score for sorting (can exceed 100)
    const score = Math.round(risk * multiplier);

    return {
        score,
        label,
        color
    };
}

export function calculateFragility(
    decision: Decision,
    allDecisions: Decision[]
): { level: 'Low' | 'Medium' | 'High', reasons: string[] } {
    const reasons: string[] = [];
    let level: 'Low' | 'Medium' | 'High' = 'Low';

    // 1. Dependency Breadth
    const directDeps = decision.dependencies.length;
    if (directDeps > 3) {
        reasons.push(`Depends on ${directDeps} other decisions`);
    }

    // 2. Assumption Dependencies
    const assumptionDeps = decision.dependencies.filter(d => d.type === 'assumption').length;
    if (assumptionDeps > 0) {
        reasons.push(`Uses assumption-level dependencies`);
    }

    // 3. Dependency Depth (Recursive)
    const visited = new Set<string>();
    const getDepth = (id: string): number => {
        if (visited.has(id)) return 0; // Cycle
        visited.add(id);

        const target = allDecisions.find(d => d.id === id);
        if (!target || target.dependencies.length === 0) return 0;

        let maxSubDepth = 0;
        for (const dep of target.dependencies) {
            maxSubDepth = Math.max(maxSubDepth, getDepth(dep.sourceDecisionId));
        }
        return 1 + maxSubDepth;
    };

    let maxDepth = 0;
    // We need to check depth for each dependency
    decision.dependencies.forEach(dep => {
        visited.clear();
        visited.add(decision.id); // Don't loop back to self
        const d = 1 + getDepth(dep.sourceDecisionId);
        if (d > maxDepth) maxDepth = d;
    });

    if (maxDepth >= 5) {
        reasons.push(`Dependency chain depth is ${maxDepth}`);
    } else if (maxDepth >= 3) {
        reasons.push(`Dependency chain depth is ${maxDepth}`);
    }

    // Scoring Logic
    let score = 0; // 0=Low, 1=Medium, 2+=High
    if (maxDepth >= 5) score += 2;
    else if (maxDepth >= 3) score += 1;

    if (directDeps > 3) score += 1;
    if (assumptionDeps > 0) score += 1;

    if (score >= 2) level = 'High';
    else if (score === 1) level = 'Medium';
    else level = 'Low';

    if (level === 'Low') reasons.length = 0; // Clear reasons if low? Or keep them? Spec says explainable. 
    // Spec says: "Fragility exists to support human reflection". Let's keep reasons even if Low if relevant, but typically Low implies no major structural risks.
    // Actually, "Low" usually means "clean".
    if (level === 'Low' && reasons.length === 0) {
        reasons.push("Self-contained or simple structure");
    }

    return { level, reasons };
}
