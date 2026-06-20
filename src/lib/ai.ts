/**
 * GravityFlow — Unified AI Service Layer
 *
 * Abstracts over OpenAI and Anthropic APIs with automatic fallback.
 * If OPENAI_API_KEY is set, uses OpenAI. If ANTHROPIC_API_KEY is set,
 * uses Anthropic. If both are set, OpenAI is primary with Anthropic fallback.
 */

import OpenAI from "openai"
import Anthropic from "@anthropic-ai/sdk"

// ─── Provider Detection ──────────────────────────────────

type AIProvider = "openai" | "anthropic" | "none"

function getAvailableProviders(): AIProvider[] {
  const providers: AIProvider[] = []
  if (process.env.OPENAI_API_KEY) providers.push("openai")
  if (process.env.ANTHROPIC_API_KEY) providers.push("anthropic")
  return providers
}

// ─── Client Singletons ──────────────────────────────────

let openaiClient: OpenAI | null = null
let anthropicClient: Anthropic | null = null

function getOpenAI(): OpenAI {
  if (!openaiClient) {
    openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  }
  return openaiClient
}

function getAnthropic(): Anthropic {
  if (!anthropicClient) {
    anthropicClient = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  }
  return anthropicClient
}

// ─── Unified Chat Interface ─────────────────────────────

export interface AIChatMessage {
  role: "system" | "user" | "assistant"
  content: string
}

export interface AIResponse {
  content: string
  provider: AIProvider
  model: string
  usage?: { inputTokens: number; outputTokens: number }
}

async function chatWithOpenAI(
  messages: AIChatMessage[],
  model = "gpt-4o-mini"
): Promise<AIResponse> {
  const client = getOpenAI()
  const response = await client.chat.completions.create({
    model,
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
    temperature: 0.3,
    max_tokens: 4096,
  })

  return {
    content: response.choices[0]?.message?.content || "",
    provider: "openai",
    model,
    usage: response.usage
      ? {
          inputTokens: response.usage.prompt_tokens,
          outputTokens: response.usage.completion_tokens,
        }
      : undefined,
  }
}

async function chatWithAnthropic(
  messages: AIChatMessage[],
  model = "claude-sonnet-4-20250514"
): Promise<AIResponse> {
  const client = getAnthropic()

  // Anthropic separates system from messages
  const systemMsg = messages.find((m) => m.role === "system")
  const userMessages = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }))

  const response = await client.messages.create({
    model,
    max_tokens: 4096,
    system: systemMsg?.content,
    messages: userMessages,
  })

  const textBlock = response.content.find((b) => b.type === "text")

  return {
    content: textBlock?.text || "",
    provider: "anthropic",
    model,
    usage: {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
    },
  }
}

/**
 * Send a chat completion request to the best available AI provider.
 * Falls back automatically if the primary provider fails.
 */
export async function chat(
  messages: AIChatMessage[],
  options?: { preferredProvider?: AIProvider }
): Promise<AIResponse> {
  const providers = getAvailableProviders()

  if (providers.length === 0) {
    throw new Error(
      "No AI provider configured. Set OPENAI_API_KEY or ANTHROPIC_API_KEY in your .env file."
    )
  }

  // Determine order
  const ordered = options?.preferredProvider
    ? [options.preferredProvider, ...providers.filter((p) => p !== options.preferredProvider)]
    : providers

  for (const provider of ordered) {
    try {
      if (provider === "openai") return await chatWithOpenAI(messages)
      if (provider === "anthropic") return await chatWithAnthropic(messages)
    } catch (err) {
      console.warn(`[AI] ${provider} failed, trying next provider...`, err)
      continue
    }
  }

  throw new Error("All AI providers failed.")
}

// ─── Convenience: Check if AI is available ──────────────

export function isAIAvailable(): boolean {
  return getAvailableProviders().length > 0
}

export function getActiveProvider(): AIProvider {
  const providers = getAvailableProviders()
  return providers[0] || "none"
}
