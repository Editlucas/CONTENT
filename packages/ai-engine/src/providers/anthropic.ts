import Anthropic from '@anthropic-ai/sdk';
import { AIError } from '../errors';
import type { AIProvider, ProviderRequest, ProviderResponse } from '../types';

/** Claude (Anthropic) — pago por uso; usa o SDK oficial. */
export const ANTHROPIC_DEFAULT_MODEL = 'claude-opus-5-5';

export class AnthropicProvider implements AIProvider {
  readonly id = 'anthropic' as const;
  readonly label = 'Anthropic Claude';
  private readonly client: Anthropic;

  constructor(
    apiKey: string,
    readonly model = ANTHROPIC_DEFAULT_MODEL,
  ) {
    this.client = new Anthropic({ apiKey, timeout: 120_000 });
  }

  async generate(req: ProviderRequest, signal?: AbortSignal): Promise<ProviderResponse> {
    try {
      const response = await this.client.beta.messages.create(
        {
          model: this.model,
          max_tokens: 16000,
          // Se a classificação de segurança recusar, o servidor tenta um modelo alternativo.
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
          system: req.system,
          messages: [{ role: 'user', content: req.prompt }],
          output_config: {
            effort: 'medium',
            format: { type: 'json_schema', schema: req.jsonSchema },
          },
        },
        { signal },
      );
      if (response.stop_reason === 'refusal') throw new AIError('refused');
      if (response.stop_reason === 'max_tokens') throw new AIError('invalid_output', true, 'max_tokens');
      const text = response.content
        .map((block) => (block.type === 'text' ? block.text : ''))
        .join('');
      if (!text) throw new AIError('invalid_output', true, 'sem texto');
      return {
        text,
        model: response.model,
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
      };
    } catch (error) {
      if (error instanceof AIError) throw error;
      if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
        throw new AIError('auth');
      }
      if (error instanceof Anthropic.NotFoundError) throw new AIError('model_not_found');
      if (error instanceof Anthropic.RateLimitError) throw new AIError('rate_limited', true);
      if (error instanceof Anthropic.BadRequestError) throw new AIError('bad_request', false, error.message);
      if (error instanceof Anthropic.APIConnectionTimeoutError) throw new AIError('timeout', true);
      if (error instanceof Anthropic.APIError) throw new AIError('unavailable', true, String(error.status));
      throw new AIError('unavailable', true);
    }
  }
}
