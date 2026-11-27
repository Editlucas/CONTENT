import { AIError } from './errors';

/**
 * Extrai o objeto JSON de uma resposta de modelo. Tolera cercas de código
 * (```json) e texto antes/depois — nunca faz eval.
 */
export function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  const candidate = fenced ? fenced[1]! : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1));
      } catch {
        // cai no erro abaixo
      }
    }
    throw new AIError('invalid_output', true, 'Resposta não é JSON válido.');
  }
}

const KEEP = new Set(['type', 'properties', 'required', 'items', 'enum', 'description', 'additionalProperties']);

/**
 * Reduz um JSON Schema ao subconjunto aceito por todos os provedores
 * (restrições como minLength/maxItems são validadas depois, com Zod).
 */
export function portableSchema(schema: unknown): Record<string, unknown> {
  if (Array.isArray(schema)) return schema.map(portableSchema) as unknown as Record<string, unknown>;
  if (!schema || typeof schema !== 'object') return schema as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(schema)) {
    if (!KEEP.has(key)) continue;
    if (key === 'properties' && value && typeof value === 'object') {
      out.properties = Object.fromEntries(Object.entries(value).map(([k, v]) => [k, portableSchema(v)]));
    } else if (key === 'items') {
      out.items = portableSchema(value);
    } else {
      out[key] = value;
    }
  }
  return out;
}
