'use client';

import { useState, useMemo, useEffect } from 'react';
import { ReactFlow, Background, Controls, Node, Edge, Position, MarkerType, useNodesState, useEdgesState } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useStore } from "@/lib/store";
import { calculateFragility } from "@/lib/intelligence";
import DecisionNode from '@/components/GraphNode';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

const nodeTypes: any = {
    decision: DecisionNode,
};

export default function VisualizePage() {
    const { decisions } = useStore();
    // Use React Flow hooks for managing state
    const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
    const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

    useEffect(() => {
        // Transform Decisions to Nodes & Edges
        if (decisions.length === 0) return;

        // 1. Calculate Depths for Layout (X-Axis)
        // We can reuse the logic from calculateFragility or just re-run a quick BFS here.
        const depths = new Map<string, number>();
        const visited = new Set<string>();

        const getDepth = (id: string): number => {
            if (depths.has(id)) return depths.get(id)!;
            if (visited.has(id)) return 0; // Cycle
            visited.add(id);

            const target = decisions.find(d => d.id === id);
            if (!target || target.dependencies.length === 0) {
                depths.set(id, 0);
                return 0;
            }

            let maxDep = 0;
            for (const dep of target.dependencies) {
                maxDep = Math.max(maxDep, getDepth(dep.sourceDecisionId));
            }
            const myDepth = 1 + maxDep;
            depths.set(id, myDepth);
            return myDepth;
        };

        decisions.forEach(d => getDepth(d.id));

        // Group by depth to determine Y-Axis
        const depthGroups = new Map<number, string[]>();
        decisions.forEach(d => {
            const depth = depths.get(d.id) || 0;
            if (!depthGroups.has(depth)) depthGroups.set(depth, []);
            depthGroups.get(depth)!.push(d.id);
        });

        const newNodes: Node[] = [];
        const newEdges: Edge[] = [];

        // Create Nodes
        decisions.forEach(d => {
            const depth = depths.get(d.id) || 0;
            const group = depthGroups.get(depth) || [];
            const index = group.indexOf(d.id);

            // Layout: 
            // X = Depth * 300 (Left to Right)
            // Y = Index * 150 (Top to Bottom centered?)

            newNodes.push({
                id: d.id,
                type: 'decision',
                position: { x: depth * 400, y: index * 250 }, // Spaced out better
                data: { decision: d, allDecisions: decisions },
            });

            // Create Edges
            d.dependencies.forEach((dep, i) => {
                newEdges.push({
                    id: `${d.id}-${dep.sourceDecisionId}-${i}`,
                    // Logic: Dependency is the SOURCE of truth. Dependent is the TARGET.
                    // Wait, usually arrows point A -> B meaning A leads to B?
                    // Or A depends on B implies B -> A?
                    // In dependency graphs, arrows usually point from Dependency TO Dependent (Data Flow).
                    // "B supports A". So B -> A.
                    source: dep.sourceDecisionId,
                    target: d.id,
                    animated: true,
                    label: dep.type === 'assumption' ? 'Assumption' : undefined,
                    style: { stroke: '#94a3b8', strokeWidth: 2 },
                    markerEnd: { type: MarkerType.ArrowClosed, color: '#94a3b8' },
                });
            });
        });

        setNodes(newNodes);
        setEdges(newEdges);

    }, [decisions, setNodes, setEdges]); // Dependencies updated

    return (
        <div className="w-full h-screen bg-slate-50 relative">
            {/* Header / Back Button */}
            <div className="absolute top-4 left-4 z-10 flex gap-4">
                <Link href="/" className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white shadow-md border hover:bg-slate-50 transition-colors">
                    <ArrowLeft className="w-5 h-5 text-slate-600" />
                </Link>
                <div className="bg-white/90 backdrop-blur px-4 py-2 rounded-lg shadow-sm border">
                    <h1 className="font-bold text-slate-800">Dependency Map</h1>
                    <p className="text-xs text-slate-500">Visualizing structural risks</p>
                </div>
            </div>

            <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={nodeTypes}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                fitView
            >
                <Background color="#cbd5e1" gap={16} />
                <Controls />
            </ReactFlow>
        </div>
    );
}
