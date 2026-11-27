import { AIError, errorFromStatus } from '../errors';
import type { AIProvider, ProviderRequest, ProviderResponse } from '../types';

/**
 * Qualquer API compatível com o formato "chat completions" (ex.: Groq,
 * OpenRouter, Ollama). Vários oferecem planos gratuitos com limites.
 */
interface ChatResponse {
  model?: string;
  choices?: { message?: { content?: string | null }; finish_reason?: string }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
}

export class OpenAICompatibleProvider implements AIProvider {
  readonly id = 'openai_compatible' as const;
  readonly label: string;

  constructor(
    private readonly baseUrl: string,
    private readonly apiKey: string,
    readonly model: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {
    this.label = `Compatível (${new URL(baseUrl).hostname})`;
  }

  async generate(req: ProviderRequest, signal?: AbortSignal): Promise<ProviderResponse> {
    const res = await this.fetchImpl(`${this.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(this.apiKey ? { authorization: `Bearer ${this.apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: 'system', content: req.system },
          { role: 'user', content: req.prompt },
        ],
        response_format: { type: 'json_object' },
        max_tokens: req.maxOutputTokens,
        temperature: 0.8,
      }),
      signal,
    });
    if (!res.ok) throw errorFromStatus(res.status, `openai-compatible ${res.status}`);
    const data = (await res.json()) as ChatResponse;
    const choice = data.choices?.[0];
    if (choice?.finish_reason === 'content_filter') throw new AIError('refused');
    const text = choice?.message?.content ?? '';
    if (!text) throw new AIError('invalid_output', true, `finish_reason=${choice?.finish_reason}`);
    return {
      text,
      model: data.model ?? this.model,
      inputTokens: data.usage?.prompt_tokens ?? 0,
      outputTokens: data.usage?.completion_tokens ?? 0,
    };
  }
}
