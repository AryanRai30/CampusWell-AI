import { handleHealthCheck } from './_lib/geminiBackend.js';

export async function GET(): Promise<Response> {
  const result = handleHealthCheck();
  return Response.json(result.body, {
    status: result.status,
    headers: { 'Cache-Control': 'no-store' },
  });
}
