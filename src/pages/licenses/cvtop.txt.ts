import license from '../../../LICENSE?raw';

// Pages and the offline ZIP both ship dist/ unchanged.
export const GET = () => new Response(license, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
