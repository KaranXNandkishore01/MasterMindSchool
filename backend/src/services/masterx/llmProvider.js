/**
 * Provider-Independent LLM Adapter for MasterX
 * Supports OpenAI, Google Gemini, Groq, OpenRouter, or deterministic local intent parsing.
 */

const AI_API_KEY = (
  process.env.AI_API_KEY ||
  process.env.OPENAI_API_KEY ||
  process.env.GEMINI_API_KEY ||
  process.env.GROQ_API_KEY ||
  ''
).trim();

function detectProvider() {
  const configured = (process.env.AI_PROVIDER || 'deterministic').trim().toLowerCase();
  if (AI_API_KEY.startsWith('AIza')) return 'gemini';
  if (AI_API_KEY.startsWith('gsk_')) return 'groq';
  if (AI_API_KEY.startsWith('sk-or-')) return 'openrouter';
  return configured;
}

const AI_PROVIDER = detectProvider();

const DEFAULT_MODELS = {
  gemini: 'gemini-2.0-flash',
  groq: 'openai/gpt-oss-20b',
  openrouter: 'meta-llama/llama-3.3-70b-instruct:free',
  openai: 'gpt-4o-mini',
};

const AI_MODEL = (process.env.AI_MODEL || DEFAULT_MODELS[AI_PROVIDER] || 'gpt-4o-mini').trim();

const OPENAI_COMPAT_ENDPOINTS = {
  openai: 'https://api.openai.com/v1/chat/completions',
  groq: 'https://api.groq.com/openai/v1/chat/completions',
  openrouter: 'https://openrouter.ai/api/v1/chat/completions',
};

/**
 * Generates an intelligent natural-language summary or response via configured LLM provider,
 * falling back gracefully to deterministic logic if no external key is set or if the provider fails.
 */
async function callLLM({ systemPrompt, userMessage, contextData = null, temperature = 0.2 }) {
  if (!AI_API_KEY || AI_PROVIDER === 'deterministic') {
    return { usedExternalLLM: false, text: null, tokensUsed: 0 };
  }

  try {
    if (AI_PROVIDER === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${AI_MODEL}:generateContent?key=${AI_API_KEY}`;
      const promptParts = [
        { text: `${systemPrompt}\n\nContext Data:\n${contextData ? JSON.stringify(contextData).slice(0, 6000) : 'None'}\n\nUser Query: ${userMessage}` }
      ];
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: promptParts }],
          generationConfig: { temperature, maxOutputTokens: 700 },
        }),
      });
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || null;
      return {
        usedExternalLLM: Boolean(text),
        text,
        tokensUsed: json?.usageMetadata?.totalTokenCount || 0,
      };
    }

    const endpoint = process.env.AI_BASE_URL || OPENAI_COMPAT_ENDPOINTS[AI_PROVIDER];
    if (endpoint) {
      let modelToUse = AI_MODEL;
      if (AI_PROVIDER === 'groq' && (AI_MODEL === 'gpt-4o-mini' || AI_MODEL === 'llama-3.3-70b-versatile')) {
        modelToUse = DEFAULT_MODELS.groq;
      } else if (AI_PROVIDER === 'openrouter' && AI_MODEL === 'gpt-4o-mini') {
        modelToUse = DEFAULT_MODELS.openrouter;
      }

      const sendCompatRequest = async (modelId) => {
        return fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${AI_API_KEY}`,
          },
          body: JSON.stringify({
            model: modelId,
            temperature,
            max_tokens: 700,
            messages: [
              { role: 'system', content: systemPrompt },
              {
                role: 'user',
                content: `${userMessage}${contextData ? `\n\nLive School Data Context:\n${JSON.stringify(contextData).slice(0, 6000)}` : ''}`,
              },
            ],
          }),
        });
      };

      let res = await sendCompatRequest(modelToUse);
      if (res.status === 404 && AI_PROVIDER === 'groq' && modelToUse !== DEFAULT_MODELS.groq) {
        res = await sendCompatRequest(DEFAULT_MODELS.groq);
      }
      if (!res.ok) throw new Error(`${AI_PROVIDER.toUpperCase()} HTTP ${res.status}`);
      const json = await res.json();
      const text = json?.choices?.[0]?.message?.content || null;
      return {
        usedExternalLLM: Boolean(text),
        text,
        tokensUsed: json?.usage?.total_tokens || 0,
      };
    }

    return { usedExternalLLM: false, text: null, tokensUsed: 0 };
  } catch (err) {
    console.warn('[MasterX LLM Notice]: Falling back to deterministic engine:', err.message);
    return { usedExternalLLM: false, text: null, tokensUsed: 0 };
  }
}

module.exports = {
  callLLM,
  AI_PROVIDER,
  AI_MODEL,
};
