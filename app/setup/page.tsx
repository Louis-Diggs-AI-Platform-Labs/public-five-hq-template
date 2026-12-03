import CostFacts from '@/components/CostFacts';
import SetupWizard from '@/components/SetupWizard';

export const metadata = { title: 'Set up F.I.V.E. HQ' };
export const dynamic = 'force-dynamic';

export default function Setup() {
  return (
    <div className="shell single">
      <main className="content narrow">
        <p className="eyebrow">Setup</p>
        <h1>Set up F.I.V.E. HQ</h1>
        <p className="lede">A few steps, about 5 minutes. Each one tells you exactly where to click.</p>
        <SetupWizard isVercel={!!process.env.VERCEL} />
        <section className="panel">
          <h3>What this costs</h3>
          <CostFacts />
        </section>
      </main>
    </div>
  );
}
