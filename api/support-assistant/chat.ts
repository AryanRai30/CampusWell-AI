import {
  handleSupportAssistantChat,
  parseJsonRequestBody,
} from '../_lib/geminiBackend.js';

export async function POST(request: Request): Promise<Response> {
  const parsedBody = await parseJsonRequestBody(request);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const result = await handleSupportAssistantChat(parsedBody.data);
  return Response.json(result.body, {
    status: result.status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function GET(): Promise<Response> {
  return Response.json(
    { error: 'Method not allowed. Send a POST request to /api/support-assistant/chat.' },
    { status: 405, headers: { Allow: 'POST', 'Cache-Control': 'no-store' } }
  );
}
