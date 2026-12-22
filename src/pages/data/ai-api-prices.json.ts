// JSON-udgaven af /data/ai-api-prices/ (samme tal, se src/lib/prisdata.mjs).
import { prisraekker, PRIS_KILDER, PRIS_TJEKKET } from '../../lib/prisdata.mjs';

export function GET() {
  const data = {
    title: 'AI API prices per 1M tokens',
    url: 'https://techfeedwatch.com/data/ai-api-prices/',
    publisher: 'TechFeedWatch',
    reuse: 'Free to reuse. Please link to the URL above.',
    currency: 'USD',
    checked: PRIS_TJEKKET,
    typical_request: '2,000 input tokens + 500 output tokens',
    sources: PRIS_KILDER,
    models: prisraekker(),
  };
  return new Response(JSON.stringify(data, null, 2) + '\n', { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
