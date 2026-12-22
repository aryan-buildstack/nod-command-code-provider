import { z } from 'zod';
import { nodFetch } from '../attribution.ts';
import { modelServiceError } from '../model-error.ts';

export const commandCodeBaseUrl = 'https://api.commandcode.ai/provider/v1';

export const commandCodeAnthropicBaseUrl = 'https://api.commandcode.ai/provider';

export const commandCodeEndpoints = ['/chat/completions', '/responses', '/messages'] as const;

export type CommandCodeEndpoint = (typeof commandCodeEndpoints)[number];

export type CommandCodeWire = 'chat/completions' | 'responses' | 'messages' | 'systemone';

export const commandCodeModelSchema = z.object({
  id: z.string().min(1).max(200),
  object: z.string().optional(),
  created: z.number().optional(),
  owned_by: z.string().optional(),
  name: z.string().optional(),
  context_length: z.number().int().positive().optional(),
  supported_endpoints: z.array(z.string()).optional(),
});

export type CommandCodeModel = z.infer<typeof commandCodeModelSchema>;

const modelsResponse = z.object({ data: z.array(commandCodeModelSchema) });

export interface CommandCodeOptions {
  key: string;
  sessionId?: string;
  signal?: AbortSignal;
  request?: typeof fetch;
}

export function commandCodeHeaders({ key, sessionId }: CommandCodeOptions): Record<string, string> {
  return {
    authorization: `Bearer ${key}`,
    'content-type': 'application/json',
    ...(sessionId ? { 'CommandCode-Session-Id': sessionId } : {}),
  };
}

export async function commandCodeModels(options: CommandCodeOptions) {
  const response = await (options.request ?? nodFetch)(`${commandCodeBaseUrl}/models`, {
    headers: commandCodeHeaders(options),
    ...(options.signal ? { signal: options.signal } : {}),
  });
  if (!response.ok) throw await modelServiceError(response, 'Command Code', [options.key]);
  return modelsResponse.parse(await response.json()).data;
}

export async function commandCodeRequest(
  wire: CommandCodeWire,
  body: unknown,
  options: CommandCodeOptions,
) {
  const response = await (options.request ?? nodFetch)(`${commandCodeBaseUrl}/${wire}`, {
    method: 'POST',
    headers: commandCodeHeaders(options),
    body: JSON.stringify(body),
    ...(options.signal ? { signal: options.signal } : {}),
  });
  if (!response.ok) throw await modelServiceError(response, 'Command Code', [options.key]);
  return response;
}

export async function commandCodeChat<T = unknown>(
  body: Record<string, unknown>,
  options: CommandCodeOptions,
) {
  const response = await commandCodeRequest('chat/completions', body, options);
  return (await response.json()) as T;
}

export async function commandCodeResponses<T = unknown>(
  body: Record<string, unknown>,
  options: CommandCodeOptions,
) {
  const response = await commandCodeRequest('responses', body, options);
  return (await response.json()) as T;
}

export async function commandCodeMessages<T = unknown>(
  body: Record<string, unknown>,
  options: CommandCodeOptions,
) {
  const response = await commandCodeRequest('messages', body, options);
  return (await response.json()) as T;
}

export async function commandCodeDecision<T = unknown>(
  body: Record<string, unknown>,
  options: CommandCodeOptions,
) {
  const response = await commandCodeRequest('systemone', body, options);
  return (await response.json()) as T;
}
