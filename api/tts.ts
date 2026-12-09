import type { IncomingMessage, ServerResponse } from 'http';
import { handleTtsRequest } from '../src/server/ttsHandler';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
  method?: string;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }
  const result = await handleTtsRequest(req.body);
  res.status(result.status).json(result.body);
}
