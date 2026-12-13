/**
 * Synthetic sample data for the MuleGraph AI "Transfer Explorer" preview.
 * Every account, amount and alert here is invented to illustrate the patterns the product detects.
 */
export const ACCOUNTS = [
  { id: 'ACC-1001', role: 'Source account', risk: 'high', x: 84, y: 200, device: 'fp-41ad',
    alert: 'Structuring: three transfers of ₹47,500–₹49,000 within 3 minutes, each just under a ₹50,000 review threshold, to accounts opened in the same week.' },
  { id: 'ACC-2045', role: 'Pass-through', risk: 'high', x: 250, y: 84, device: 'fp-9c1e',
    alert: 'Pass-through mule: forwards 99.6% of incoming funds within 19 minutes. Shares device fingerprint fp-9c1e with ACC-2078.' },
  { id: 'ACC-2078', role: 'Pass-through', risk: 'high', x: 250, y: 200, device: 'fp-9c1e',
    alert: 'Pass-through mule: forwards 99.4% of incoming funds within 21 minutes. Shares device fingerprint fp-9c1e with ACC-2045.' },
  { id: 'ACC-3110', role: 'Pass-through', risk: 'medium', x: 250, y: 316, device: 'fp-77b0',
    alert: 'Rapid forwarding: 99.2% of incoming funds leave within 21 minutes. No shared device yet.' },
  { id: 'ACC-4402', role: 'Collector', risk: 'high', x: 420, y: 200, device: 'fp-0d3f',
    alert: 'Fan-in collector: receives from three newly linked accounts, moves ₹1,40,000 to a wallet and returns ₹2,000 to ACC-1001, closing a circular flow.' },
  { id: 'ACC-7300', role: 'Cash-out wallet', risk: 'medium', x: 572, y: 108, device: 'fp-5a12',
    alert: 'Cash-out endpoint: receives the consolidated amount and has no outgoing transfers in this sample.' },
  { id: 'ACC-6021', role: 'Retail customer', risk: 'low', x: 470, y: 336, device: 'fp-c210', alert: null },
  { id: 'ACC-5590', role: 'Merchant', risk: 'low', x: 588, y: 290, device: 'fp-e9b4', alert: null },
];

export const TRANSFERS = [
  { from: 'ACC-1001', to: 'ACC-2045', amount: 48000, time: '09:02' },
  { from: 'ACC-1001', to: 'ACC-2078', amount: 47500, time: '09:03' },
  { from: 'ACC-1001', to: 'ACC-3110', amount: 49000, time: '09:05' },
  { from: 'ACC-2045', to: 'ACC-4402', amount: 47800, time: '09:21' },
  { from: 'ACC-2078', to: 'ACC-4402', amount: 47200, time: '09:24' },
  { from: 'ACC-3110', to: 'ACC-4402', amount: 48600, time: '09:26' },
  { from: 'ACC-4402', to: 'ACC-7300', amount: 140000, time: '09:40' },
  { from: 'ACC-4402', to: 'ACC-1001', amount: 2000, time: '10:05', curve: { x: 252, y: 560 } },
  { from: 'ACC-6021', to: 'ACC-5590', amount: 1250, time: '11:12' },
  { from: 'ACC-5590', to: 'ACC-6021', amount: 300, time: '11:40', curve: { x: 560, y: 380 } },
];

/** tone + alpha name a palette colour (lib/palette.js) for canvas code; color is the same as a CSS value. */
const risk = (label, tone, alpha) => ({ label, tone, alpha, color: `rgb(var(--rgb-${tone}) / ${alpha})` });
export const RISK = {
  high: risk('High risk', 'red', 1),
  medium: risk('Medium risk', 'ink', 1),
  low: risk('Low risk', 'ink', 0.6),
};

export const byId = Object.fromEntries(ACCOUNTS.map((a) => [a.id, a]));
export const inr = (n) => `₹${n.toLocaleString('en-IN')}`;
