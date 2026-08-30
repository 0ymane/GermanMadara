# LiteLLM for multi-provider AI letter generation

We chose LiteLLM as the abstraction layer for AI Cover Letter generation, rather than the raw openai SDK or provider-specific SDKs.

The raw openai SDK would work for Groq and OpenRouter (both are OpenAI-compatible), but Gemini's native API has different shapes. LiteLLM provides a unified `acompletion()` interface across all three providers with built-in fallback chains, cost tracking, and retry logic.

Provider configuration is externalized in `quality_config.yaml`, not hardcoded. The fallback chain is ordered by German language quality: Claude (via OpenRouter) > Gemini > Groq. Circuit breaker pattern: N failures in a window → provider marked cooling down → skipped for subsequent requests.

Every Generation records provenance: provider, model, was_fallback, token counts, cost_usd. This data surfaces in the UI so the user knows if a degraded-provider generation was used.
