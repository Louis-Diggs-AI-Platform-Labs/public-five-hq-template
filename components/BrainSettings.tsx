'use client';
// Settings → K.I.N.'s brain: model, web search, name, time zone — plus this month's usage and cost.
import { useEffect, useState } from 'react';
import { MODELS, PRICES_CHECKED, PRICING_URL, WEB_SEARCH_PER_1K, estimateCost, formatRate, formatUsd } from '@/lib/pricing';
import type { AppSettings } from '@/lib/settings';
import type { Me, UsageSummary } from '@/lib/store/types';
import InfoTip from './InfoTip';

// A typical K.I.N. message: your categories, tasks and recent notes (~4,000 tokens) go in;
// a short reply plus filing instructions (~300 tokens) come out. Bigger HQs send more.
const TYPICAL_IN = 4000;
const TYPICAL_OUT = 300;

export default function BrainSettings({ aiReady }: { aiReady: boolean }) {
  const [s, setS] = useState<AppSettings | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [usage, setUsage] = useState<UsageSummary | null>(null);
  const [msg, setMsg] = useState('');

  const load = () =>
    fetch('/api/settings')
      .then((r) => r.json())
      .then((d) => {
        if (d.settings) setS(d.settings);
        if (d.me) setMe(d.me);
        if (d.usage) setUsage(d.usage);
      });
  useEffect(() => {
    load();
  }, []);

  async function save(patch: Partial<AppSettings>) {
    setMsg('');
    const r = await fetch('/api/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) });
    const d = await r.json();
    if (!r.ok) return setMsg(d.error || 'Could not save.');
    setS(d.settings);
    setMsg('Saved.');
  }

  if (!s) return <p className="muted small">Loading…</p>;
  const owner = !!me?.isOwner;
  const known = MODELS.some((m) => m.id === s.model);

  return (
    <div className="brain">
      {!aiReady && (
        <p className="chip warn">
          No Claude API key yet — K.I.N. is in offline mode and nothing below is being charged. <a href="/setup">Set it up →</a>
        </p>
      )}

      <h4>
        Model <InfoTip id="model" />
      </h4>
      <div className="model-list" role="radiogroup" aria-label="Claude model">
        {MODELS.map((m) => {
          const per = estimateCost(m.id, TYPICAL_IN, TYPICAL_OUT);
          return (
            <label key={m.id} className={`model-opt ${s.model === m.id ? 'on' : ''}`}>
              <input type="radio" name="model" checked={s.model === m.id} disabled={!owner} onChange={() => save({ model: m.id })} />
              <span>
                <b>{m.label}</b>
                <span className="muted small">{m.blurb}</span>
                <span className="small">
                  {formatRate(m.input)} / {formatRate(m.output)} per million tokens in / out · typical message ≈ <b>{formatUsd(per)}</b> (≈ {formatUsd((per || 0) * 100)} per 100 messages)
                </span>
              </span>
            </label>
          );
        })}
        {!known && <p className="small muted">Current model: {s.model} (not in the price list, so costs show as “not priced”).</p>}
      </div>

      <label className="toggle-row">
        <input type="checkbox" checked={s.webSearch} disabled={!owner} onChange={(e) => save({ webSearch: e.target.checked })} />
        <span>
          <span>
            <b>Let K.I.N. search the web</b> <InfoTip id="webSearch" />
          </span>
          <span className="muted small">
            For current prices, rates, news and hours. Costs ${WEB_SEARCH_PER_1K} per 1,000 searches (1¢ each) plus the extra text it reads. K.I.N.
            uses at most 3 searches per message, and only when needed.
          </span>
        </span>
      </label>

      <div className="two-col">
        <label>
          <span className="small muted">What K.I.N. calls the owner</span>
          <input defaultValue={s.ownerName} disabled={!owner} onBlur={(e) => e.target.value !== s.ownerName && save({ ownerName: e.target.value })} />
        </label>
        <label>
          <span className="small muted">Time zone (for “Friday”, “tomorrow”)</span>
          <input defaultValue={s.timezone} disabled={!owner} onBlur={(e) => e.target.value !== s.timezone && save({ timezone: e.target.value })} />
        </label>
      </div>
      <label className="limit-row">
        <span className="small muted">
          Daily limit per person (messages in 24 hours, 0 = no limit) <InfoTip id="dailyLimit" />
        </span>
        <input
          type="number"
          min={0}
          max={10000}
          defaultValue={s.messagesPerDay}
          disabled={!owner}
          onBlur={(e) => Number(e.target.value) !== s.messagesPerDay && save({ messagesPerDay: Number(e.target.value) })}
        />
        <span className="small muted">
          At the current model, {s.messagesPerDay || 'unlimited'} messages ≈ {s.messagesPerDay ? formatUsd((estimateCost(s.model, TYPICAL_IN, TYPICAL_OUT) || 0) * s.messagesPerDay) : 'no cap'} per person per day at most.
        </span>
      </label>
      {!owner && <p className="muted small">Only the owner can change these.</p>}
      {msg && <p className="small ok">{msg}</p>}

      <h4>
        Usage this month <InfoTip id="usage" />
      </h4>
      {usage && (
        <>
          <dl className="usage-grid">
            <div>
              <dt>Messages to K.I.N.</dt>
              <dd>{usage.messages}</dd>
            </div>
            <div>
              <dt>Tokens in / out</dt>
              <dd>
                {usage.inputTokens.toLocaleString()} / {usage.outputTokens.toLocaleString()}
              </dd>
            </div>
            <div>
              <dt>Web searches</dt>
              <dd>{usage.webSearches}</dd>
            </div>
            <div>
              <dt>Premium voice characters</dt>
              <dd>{usage.voiceCharacters.toLocaleString()}</dd>
            </div>
            <div className="big">
              <dt>Estimated Claude cost</dt>
              <dd>{formatUsd(usage.costUsd)}</dd>
            </div>
          </dl>
          <h4>
            Personal vs Business <InfoTip id="costSplit" />
          </h4>
          <dl className="usage-grid split">
            {(['personal', 'business', 'general'] as const).map((k) => {
              const row = usage.byMode?.find((b) => b.mode === k);
              return (
                <div key={k} className={`m-${k}`}>
                  <dt>{k === 'personal' ? 'Personal' : k === 'business' ? 'Business' : 'General / not filed'}</dt>
                  <dd>{formatUsd(row?.costUsd || 0)}</dd>
                  <span className="small muted">{row?.messages || 0} messages</span>
                </div>
              );
            })}
          </dl>
          {usage.byModel.length > 1 && (
            <p className="small muted">
              {usage.byModel.map((b) => `${b.model}: ${b.messages} messages, ${formatUsd(b.costUsd)}`).join(' · ')}
            </p>
          )}
        </>
      )}
      <p className="muted small">
        Everyone’s messages in this F.I.V.E. HQ count toward the owner’s Claude bill. Figures are estimates from published prices (checked {PRICES_CHECKED};{' '}
        <a href={PRICING_URL} target="_blank" rel="noreferrer">current prices</a>). Your actual bill is in the{' '}
        <a href="https://console.anthropic.com" target="_blank" rel="noreferrer">Anthropic Console</a>, where you can also set a spending limit.
        Premium-voice characters are billed by ElevenLabs against your plan’s credits.
      </p>
    </div>
  );
}
