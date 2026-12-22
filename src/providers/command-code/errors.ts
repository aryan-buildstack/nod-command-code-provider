import type { ModelFailure } from '../../ports/agent.ts';

export const commandCodeErrorCodes = [
  'unsupported_model',
  'session_id_required',
  'invalid_request_error',
  'authentication_error',
  'permission_error',
  'upgrade_required',
  'model_region_unavailable',
  'content_policy_refused',
  'upstream_refused',
  'request_too_large',
  'cmd_zdr_no_providers',
  'rate_limit_error',
  'model_temporarily_unavailable',
  'upstream_unavailable',
  'overloaded_error',
  'server_error',
  'api_error',
] as const;

export type CommandCodeErrorCode = (typeof commandCodeErrorCodes)[number];

export interface CommandCodeError {
  code?: string;
  type?: string;
  message?: string;
}

const failureKinds: Record<string, ModelFailure['kind']> = {
  unsupported_model: 'invalid_request',
  session_id_required: 'invalid_request',
  invalid_request_error: 'invalid_request',
  authentication_error: 'authentication',
  permission_error: 'permission',
  upgrade_required: 'permission',
  model_region_unavailable: 'permission',
  content_policy_refused: 'invalid_request',
  upstream_refused: 'unavailable',
  request_too_large: 'context_too_large',
  cmd_zdr_no_providers: 'invalid_request',
  rate_limit_error: 'rate_limited',
  model_temporarily_unavailable: 'unavailable',
  upstream_unavailable: 'unavailable',
  overloaded_error: 'unavailable',
  server_error: 'unavailable',
  api_error: 'unavailable',
};

function field(value: unknown) {
  return typeof value === 'string' && value ? value : undefined;
}

export function commandCodeError(text: string | undefined): CommandCodeError | undefined {
  if (!text) return undefined;
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try {
      const body = JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
      const error = body.error;
      if (typeof error === 'string') return { message: error };
      const envelope =
        error && typeof error === 'object' ? (error as Record<string, unknown>) : body;
      const parsed: CommandCodeError = {
        code: field(envelope.code),
        type: field(envelope.type),
        message: field(envelope.message) ?? field(envelope.detail),
      };
      if (parsed.code || parsed.type || parsed.message) return parsed;
    } catch {}
  }
  const known = commandCodeErrorCodes.find((code) => text.includes(code));
  return known ? { code: known } : undefined;
}

export function commandCodeFailure(
  error: CommandCodeError | undefined,
  status: number | undefined,
  text?: string,
): ModelFailure | undefined {
  const body = error ?? commandCodeError(text);
  const code = body?.code ?? body?.type;
  const kind = code ? failureKinds[code] : undefined;
  return kind ? { kind, ...(status ? { status } : {}) } : undefined;
}
