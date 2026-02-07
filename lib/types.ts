export type DecisionState = 'Fresh' | 'Stable' | 'At Risk' | 'Stale' | 'Invalidated';

export type AssumptionStatus = 'valid' | 'broken' | 'uncertain';

export interface Assumption {
  id: string;
  text: string;
  status: AssumptionStatus;
  lastCheckedAt: string; // ISO Date
}

export type DependencyType = 'decision' | 'assumption';

export interface DependencyItem {
  type: DependencyType;
  sourceDecisionId: string;
  assumptionId?: string; // Required if type is 'assumption'
}

export interface Decision {
  id: string;
  title: string;
  context: string;

  // Confidence & Health
  userConfidence: number; // 0-100, User Set
  systemHealth: number;   // 0-100, Computed
  state: DecisionState;
  costOfDelay?: 'low' | 'medium' | 'high'; // Added for Cost of Delay feature
  fragility?: {
    level: 'Low' | 'Medium' | 'High';
    reasons: string[];
  };

  // Relations
  dependencies: DependencyItem[]; // Structured dependencies
  conflicts: string[];    // IDs of conflicting decisions

  // Logic
  assumptions: Assumption[];

  // Metadata
  createdAt: string;
  updatedAt: string;
  lastReviewedAt?: string; // Explicit human review
  expiryDate?: string;

  // Audit
  history: HistoryEvent[];
}

export interface HistoryEvent {
  id: string;
  date: string;
  type: 'created' | 'updated' | 'reviewed' | 'decay' | 'dependency_fail' | 'assumption_broken';
  message: string;
  reason?: string; // "Why" this happened
  previousConfidence?: number;
  newConfidence?: number;
}

export interface HealthResult {
  score: number;
  state: DecisionState;
  reasons: string[];
}
