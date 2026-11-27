import { AIError, errorFromStatus } from '../errors';
import type { AIProvider, ProviderRequest, ProviderResponse } from '../types';

/**
 * Google Gemini API (possui plano gratuito, com limites de uso).
 * Atenção: no plano gratuito o Google pode usar o conteúdo enviado para
 * melhorar seus produtos — avalie antes de usar com dados de clientes.
 */
const BASE = 'https://generativelanguage.googleapis.com/v1beta';
export const GEMINI_DEFAULT_MODEL = 'gemini-2.5-flash';

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };
  modelVersion?: string;
}

/** Modelo descoberto automaticamente quando o configurado não existe mais. */
let discovered: string | undefined;

export class GeminiProvider implements AIProvider {
  readonly id = 'gemini' as const;
  readonly label = 'Google Gemini';

  constructor(
    private readonly apiKey: string,
    private configuredModel = GEMINI_DEFAULT_MODEL,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  get model() {
    return discovered ?? this.configuredModel;
  }

  async generate(req: ProviderRequest, signal?: AbortSignal): Promise<ProviderResponse> {
    try {
      return await this.call(this.model, req, signal);
    } catch (e) {
      if (e instanceof AIError && e.code === 'model_not_found' && !discovered) {
        discovered = await this.discoverFlashModel(signal);
        if (discovered) return this.call(discovered, req, signal);
      }
      throw e;
    }
  }

  private async call(model: string, req: ProviderRequest, signal?: AbortSignal): Promise<ProviderResponse> {
    const res = await this.fetchImpl(`${BASE}/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': this.apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: req.system }] },
        contents: [{ role: 'user', parts: [{ text: req.prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          // Modelos com "thinking" consomem parte deste limite.
          maxOutputTokens: Math.max(req.maxOutputTokens, 8192),
          temperature: 0.8,
        },
      }),
      signal,
    });
    if (!res.ok) throw errorFromStatus(res.status, `gemini ${res.status}`);
    const data = (await res.json()) as GeminiResponse;
    if (data.promptFeedback?.blockReason) throw new AIError('refused', false, data.promptFeedback.blockReason);
    const candidate = data.candidates?.[0];
    if (candidate?.finishReason === 'SAFETY' || candidate?.finishReason === 'PROHIBITED_CONTENT') {
      throw new AIError('refused', false, candidate.finishReason);
    }
    const text = (candidate?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? '').join('');
    if (!text) throw new AIError('invalid_output', true, `finishReason=${candidate?.finishReason}`);
    return {
      text,
      model: data.modelVersion ?? model,
      inputTokens: data.usageMetadata?.promptTokenCount ?? 0,
      outputTokens: (data.usageMetadata?.candidatesTokenCount ?? 0) + (data.usageMetadata?.thoughtsTokenCount ?? 0),
    };
  }

  /** Escolhe o modelo "flash" estável mais recente disponível para a chave. */
  private async discoverFlashModel(signal?: AbortSignal): Promise<string | undefined> {
    const res = await this.fetchImpl(`${BASE}/models?pageSize=200`, { headers: { 'x-goog-api-key': this.apiKey }, signal });
    if (!res.ok) return undefined;
    const data = (await res.json()) as { models?: { name: string; supportedGenerationMethods?: string[] }[] };
    const candidates = (data.models ?? [])
      .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
      .map((m) => m.name.replace(/^models\//, ''))
      .map((id) => ({ id, version: /^gemini-(\d+(?:\.\d+)?)-flash$/.exec(id)?.[1] }))
      .filter((m): m is { id: string; version: string } => Boolean(m.version))
      .sort((a, b) => Number(b.version) - Number(a.version));
    return candidates[0]?.id;
  }
}

/** Apenas para testes. */
export function resetGeminiDiscovery() {
  discovered = undefined;
}
