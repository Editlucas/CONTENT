import { afterEach, describe, expect, it } from 'vitest';
import { GeminiProvider, resetGeminiDiscovery } from './gemini';
import { OpenAICompatibleProvider } from './openai-compatible';

const req = { system: 's', prompt: 'p', jsonSchema: {}, maxOutputTokens: 1000 };

function fakeFetch(routes: Record<string, () => { status: number; body: unknown }>) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const impl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    const key = Object.keys(routes).find((k) => url.includes(k));
    const r = key ? routes[key]!() : { status: 500, body: {} };
    return new Response(JSON.stringify(r.body), { status: r.status, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  return { impl, calls };
}

afterEach(() => resetGeminiDiscovery());

describe('GeminiProvider', () => {
  it('envia a chave no cabeçalho (não na URL) e soma tokens de raciocínio', async () => {
    const f = fakeFetch({
      ':generateContent': () => ({
        status: 200,
        body: {
          candidates: [{ content: { parts: [{ text: 'pensando', thought: true }, { text: '{"ok":true}' }] }, finishReason: 'STOP' }],
          usageMetadata: { promptTokenCount: 5, candidatesTokenCount: 7, thoughtsTokenCount: 3 },
        },
      }),
    });
    const r = await new GeminiProvider('chave', 'gemini-2.5-flash', f.impl).generate(req);
    expect(r).toMatchObject({ text: '{"ok":true}', inputTokens: 5, outputTokens: 10 });
    expect(f.calls[0]!.url).not.toContain('chave');
    expect((f.calls[0]!.init!.headers as Record<string, string>)['x-goog-api-key']).toBe('chave');
  });

  it('modelo inexistente: descobre o flash estável mais recente e repete', async () => {
    const f = fakeFetch({
      'models/gemini-old:generateContent': () => ({ status: 404, body: {} }),
      'models?pageSize': () => ({
        status: 200,
        body: {
          models: [
            { name: 'models/gemini-2.5-flash', supportedGenerationMethods: ['generateContent'] },
            { name: 'models/gemini-3.1-flash', supportedGenerationMethods: ['generateContent'] },
            { name: 'models/gemini-3.5-flash-preview', supportedGenerationMethods: ['generateContent'] },
            { name: 'models/gemini-3.1-pro', supportedGenerationMethods: ['generateContent'] },
          ],
        },
      }),
      'models/gemini-3.1-flash:generateContent': () => ({
        status: 200,
        body: { candidates: [{ content: { parts: [{ text: '{}' }] } }] },
      }),
    });
    const p = new GeminiProvider('k', 'gemini-old', f.impl);
    await p.generate(req);
    expect(p.model).toBe('gemini-3.1-flash');
  });

  it('bloqueio de segurança vira "refused"; 429 vira "rate_limited"', async () => {
    const blocked = fakeFetch({ ':generateContent': () => ({ status: 200, body: { promptFeedback: { blockReason: 'SAFETY' } } }) });
    await expect(new GeminiProvider('k', 'm', blocked.impl).generate(req)).rejects.toMatchObject({ code: 'refused' });
    const limited = fakeFetch({ ':generateContent': () => ({ status: 429, body: {} }) });
    await expect(new GeminiProvider('k', 'm', limited.impl).generate(req)).rejects.toMatchObject({ code: 'rate_limited', retryable: true });
  });
});

describe('OpenAICompatibleProvider', () => {
  it('usa chat/completions com JSON e Bearer', async () => {
    const f = fakeFetch({
      '/chat/completions': () => ({
        status: 200,
        body: { model: 'llama', choices: [{ message: { content: '{"a":1}' }, finish_reason: 'stop' }], usage: { prompt_tokens: 3, completion_tokens: 4 } },
      }),
    });
    const r = await new OpenAICompatibleProvider('https://api.groq.com/openai/v1/', 'gsk', 'llama', f.impl).generate(req);
    expect(r).toMatchObject({ text: '{"a":1}', inputTokens: 3, outputTokens: 4 });
    expect(f.calls[0]!.url).toBe('https://api.groq.com/openai/v1/chat/completions');
    const body = JSON.parse(String(f.calls[0]!.init!.body));
    expect(body.response_format).toEqual({ type: 'json_object' });
  });
  it('401 vira "auth"', async () => {
    const f = fakeFetch({ '/chat/completions': () => ({ status: 401, body: {} }) });
    await expect(new OpenAICompatibleProvider('https://x.dev/v1', 'k', 'm', f.impl).generate(req)).rejects.toMatchObject({ code: 'auth' });
  });
});
