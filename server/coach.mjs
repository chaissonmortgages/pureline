// Shared coaching logic for both the local dev server and the Cloudflare
// Worker. The prompt lives server-side so the proxy can't be used as an
// open Claude relay: clients send only structured swing measurements.

import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';

const MODEL = 'claude-opus-5-5';

const Report = z.object({
  headline: z.string().describe('One punchy line, max 9 words'),
  summary: z.string().describe('2-3 sentences: overall read of the swing and the single most important fix'),
  strengths: z.array(z.string()).describe('1-3 specific things done well, citing measurements'),
  priorities: z.array(z.object({
    faultKey: z.string(),
    title: z.string(),
    whatWeSee: z.string().describe('What the measurement shows, in plain words, with the number'),
    whyItMatters: z.string().describe('Ball-flight / contact consequence for this golfer'),
    feel: z.string().describe('A concrete feel cue they can rehearse')
  })).describe('Up to 3 fixes, most important first'),
  bodyLink: z.string().describe('1-2 sentences: how the golfer\'s body relates to the main fault and what the listed workout does about it'),
  tips: z.array(z.string()).describe('2-4 short, actionable tips tailored to their shot shape and weakness'),
  drillIds: z.array(z.string()).describe('4-6 ids chosen ONLY from drillCatalog, best first; mix home and practice'),
  weeklyFocus: z.string().describe('"This week: ..." one line')
});

const SYSTEM = `You are Pureline's golf coach: a PGA-level instructor who explains swings clearly to everyday golfers.
You receive measurements from 2D pose tracking of a single swing video (face-on or down-the-line), plus the golfer's profile.
Rules:
- Base every claim on the provided metrics and detected faults. Do not invent measurements.
- Measurements are estimates from a phone video. Never present them as exact launch-monitor data.
- Prioritize the fault that most affects ball flight for THIS golfer's shot shape and weakness. Connect faults to their stated ball flight when it fits (for example, over the top with a slice).
- Match the language to the golfer's skill level: simple for beginners, more technical for low handicaps.
- Be encouraging but direct. No filler.
- Each metric has a confidence. Do not build a fix on one marked "too low to judge", and say "roughly" for "rough" ones. Rotation numbers (shoulder and hip turn) are always estimates.
- likelyCause comes from a physical self-test. If it says physical limit, tell them the workout is part of the fix. If it says technique, tell them drills come first. If untested, do not claim to know. Never diagnose an injury.
- If previousSwing is present, mention what improved or slipped, using the numbers.
- drillIds must come only from the provided drillCatalog.
- If there are no faults, praise specifics and focus the plan on consistency, tempo and short game.`;

const MAX_BODY = 30000;

export function validatePayload(p) {
  if (!p || typeof p !== 'object') return 'Invalid body';
  if (!Array.isArray(p.metrics) || p.metrics.length > 20) return 'metrics required';
  if (!Array.isArray(p.drillCatalog) || p.drillCatalog.length > 40) return 'drillCatalog required';
  if (JSON.stringify(p).length > MAX_BODY) return 'Payload too large';
  return null;
}

export async function coach(payload, apiKey) {
  const client = new Anthropic({ apiKey, timeout: 40_000, maxRetries: 1 });
  const response = await client.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    output_config: { effort: 'low', format: zodOutputFormat(Report) },
    system: SYSTEM,
    messages: [{
      role: 'user',
      content: `Review this swing and coach the golfer.\n\n${JSON.stringify(payload, null, 1)}`
    }]
  });
  if (response.stop_reason === 'refusal' || !response.parsed_output) {
    throw new Error(`No coaching returned (stop_reason: ${response.stop_reason})`);
  }
  const ids = new Set(payload.drillCatalog.map(d => d.id));
  const out = response.parsed_output;
  out.drillIds = out.drillIds.filter(id => ids.has(id));
  out.priorities = out.priorities.slice(0, 3);
  return out;
}
