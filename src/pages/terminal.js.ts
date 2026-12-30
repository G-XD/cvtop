import { transformWithOxc } from 'vite';
import source from '../client/terminal.ts?raw';

// Emit a classic, relative script so the downloaded site also works over file://.
export async function GET() {
  const { code } = await transformWithOxc(source, 'terminal.ts');
  return new Response(code, { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });
}
