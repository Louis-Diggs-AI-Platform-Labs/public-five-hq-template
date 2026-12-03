// "What this costs" at a glance. Shown on the setup page and in Settings.
// Plain facts with links to each provider's own pricing page (the source of truth).
import Link from 'next/link';
import { MODELS, PRICES_CHECKED, PRICING_URL, WEB_SEARCH_PER_1K, formatRate } from '@/lib/pricing';

export default function CostFacts() {
  const haiku = MODELS[0];
  return (
    <div className="cost-facts">
      <table>
        <thead>
          <tr>
            <th>Service</th>
            <th>What it does</th>
            <th>Cost</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <b>Vercel</b> (Hobby)
            </td>
            <td>Hosts the website</td>
            <td>
              Free. Hobby is for personal, non-commercial use; business use needs Pro.{' '}
              <a href="https://vercel.com/pricing" target="_blank" rel="noreferrer">Pricing</a>
            </td>
          </tr>
          <tr>
            <td>
              <b>Supabase</b> (Free)
            </td>
            <td>Database + logins</td>
            <td>
              Free for 2 projects. A free project pauses after 1 week with no activity (restore it with one click).{' '}
              <a href="https://supabase.com/pricing" target="_blank" rel="noreferrer">Pricing</a>
            </td>
          </tr>
          <tr>
            <td>
              <b>Anthropic</b> (Claude API)
            </td>
            <td>K.I.N.’s brain</td>
            <td>
              <b>Pay per use — not free.</b> Default model {haiku.label.split(' —')[0]}: {formatRate(haiku.input)} per million tokens read and {formatRate(haiku.output)}{' '}
              per million written (a token is about ¾ of a word) — typically a small fraction of a cent per message. Web search, if you turn it on: ${WEB_SEARCH_PER_1K} per 1,000 searches.
              New accounts get a small amount of test credit.{' '}
              <a href={PRICING_URL} target="_blank" rel="noreferrer">Pricing</a>
            </td>
          </tr>
          <tr>
            <td>
              <b>Browser voice</b>
            </td>
            <td>Mic + spoken replies</td>
            <td>Free (built into your browser).</td>
          </tr>
          <tr>
            <td>
              <b>ElevenLabs</b> (optional)
            </td>
            <td>Premium voice</td>
            <td>
              Free plan includes a monthly credit allowance; paid plans start at a few dollars a month.{' '}
              <a href="https://elevenlabs.io/pricing/api" target="_blank" rel="noreferrer">Pricing</a>
            </td>
          </tr>
        </tbody>
      </table>
      <p className="muted small">
        Prices checked {PRICES_CHECKED}. Providers change prices; their pages above are the source of truth. This app shows an
        estimate of what each K.I.N. message cost, and a monthly total in Settings. <Link href="/docs/costs">Full cost guide →</Link>
      </p>
    </div>
  );
}
