import { z } from 'zod';
import { AIError } from './errors';
import { extractJson, portableSchema } from './json';
import { buildSystemPrompt, buildUserPrompt } from './prompt';
import { TASKS, type TaskId, type TaskOutput } from './tasks';
import type { AIProvider, BrandContext } from './types';

export interface TaskResult<T extends TaskId> {
  task: T;
  input: Record<string, unknown>;
  output: TaskOutput<T>;
  provider: AIProvider['id'];
  model: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
}

/**
 * Executa uma tarefa: valida a entrada, monta o prompt com o contexto da
 * marca, chama o provedor e valida a saída. Uma nova tentativa é feita
 * apenas quando a resposta veio em formato inválido (a chamada não tem
 * efeitos externos, então repetir é seguro).
 */
export async function runTask<T extends TaskId>(
  provider: AIProvider,
  task: T,
  rawInput: unknown,
  brand: BrandContext,
  { signal, attempts = 2 }: { signal?: AbortSignal; attempts?: number } = {},
): Promise<TaskResult<T>> {
  const def = TASKS[task];
  const parsedInput = def.input.safeParse(rawInput);
  if (!parsedInput.success) throw new AIError('invalid_input', false, parsedInput.error.message);
  const input = parsedInput.data as Record<string, unknown>;

  const schema = portableSchema(z.toJSONSchema(def.output));
  const system = buildSystemPrompt(task, brand);
  const prompt = buildUserPrompt(input, schema);

  let lastError: AIError | undefined;
  let tokensIn = 0;
  let tokensOut = 0;
  const started = Date.now();

  for (let i = 0; i < attempts; i++) {
    const response = await provider.generate({ system, prompt, jsonSchema: schema, maxOutputTokens: def.maxOutputTokens }, signal);
    tokensIn += response.inputTokens;
    tokensOut += response.outputTokens;
    try {
      const output = def.output.safeParse(extractJson(response.text));
      if (!output.success) throw new AIError('invalid_output', true, output.error.message);
      return {
        task,
        input,
        output: output.data as TaskOutput<T>,
        provider: provider.id,
        model: response.model,
        inputTokens: tokensIn,
        outputTokens: tokensOut,
        latencyMs: Date.now() - started,
      };
    } catch (e) {
      lastError = e instanceof AIError ? e : new AIError('invalid_output', true);
    }
  }
  throw lastError ?? new AIError('invalid_output');
}
