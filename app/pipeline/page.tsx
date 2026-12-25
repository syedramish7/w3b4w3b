import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { BRAND } from '@/lib/brand';
import { PipelineSection } from '@/components/pipeline/PipelineSection';

export const metadata: Metadata = {
  title: `How It Works — ${BRAND.name}`,
  description: `From Prompt to Production: explore the live AI orchestration pipeline powering ${BRAND.name} (${BRAND.slug}).`,
};

export default function PipelinePage() {
  return (
    <div className="min-h-screen bg-black text-zinc-100 flex flex-col">
      <header className="sticky top-0 z-20 border-b border-zinc-900 bg-black/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-5 h-14 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to {BRAND.name}
          </Link>

          <Link
            href="/"
            className="rounded-full bg-white hover:bg-zinc-200 text-black px-3.5 py-1.5 text-xs font-semibold transition-colors"
          >
            Launch Builder
          </Link>
        </div>
      </header>

      <PipelineSection id="pipeline" showStandaloneLink={false} />
    </div>
  );
}
