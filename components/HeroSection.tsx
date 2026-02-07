import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';

export function HeroSection() {
    return (
        <section className="bg-blue-50 rounded-[2.5rem] p-12 md:p-16 mb-12 text-center relative overflow-hidden">
            {/* Decorative background element mimicking the 'blob' in the reference */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-100 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 opacity-50 pointer-events-none" />

            <div className="relative z-10 max-w-2xl mx-auto space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/60 backdrop-blur-sm rounded-full text-sm font-medium text-slate-600 border border-slate-100 shadow-sm">
                    <Sparkles className="w-4 h-4 text-sky-500" />
                    <span>Operational Decision Intelligence</span>
                </div>

                <h1 className="text-4xl md:text-5xl font-bold text-slate-800 tracking-tight leading-tight">
                    Your Safe Space For <br /> <span className="text-sky-600">Complex Decisions</span>
                </h1>

                <p className="text-lg text-slate-600 leading-relaxed">
                    Prioritize your team's mental clarity. Track reasoning, visualize decay, and make decisions with confidence and peace of mind.
                </p>

                <div className="pt-4 flex items-center justify-center gap-4">
                    <Link
                        href="/create"
                        className="inline-flex items-center gap-2 bg-slate-900 text-white px-8 py-4 rounded-2xl font-semibold shadow-lg shadow-slate-900/10 hover:shadow-xl hover:scale-105 transition-all text-lg"
                    >
                        New Decision
                        <ArrowRight className="w-5 h-5" />
                    </Link>
                    <Link
                        href="/visualize"
                        className="inline-flex items-center gap-2 bg-white text-slate-700 border border-slate-200 px-8 py-4 rounded-2xl font-semibold shadow-sm hover:bg-slate-50 hover:scale-105 transition-all text-lg"
                    >
                        View Map
                        <Sparkles className="w-5 h-5 text-sky-500" />
                    </Link>
                </div>
            </div>
        </section>
    );
}
