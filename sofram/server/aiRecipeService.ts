import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type { MealType } from '../src/types';
import type { IngredientUnit, RecipeBlueprint } from './curatedRecipes';

const RETRY_DELAYS_MS = [2000, 5000, 10000] as const;

export class AiServiceUnavailableError extends Error {
  public readonly statusCode: number;
  public readonly isTransient: boolean;

  constructor(message: string, statusCode = 503, isTransient = true) {
    super(message);
    this.name = 'AiServiceUnavailableError';
    this.statusCode = statusCode;
    this.isTransient = isTransient;
  }
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new AiServiceUnavailableError(
      'Özel tarif yapay zekâ servisi şu an yapılandırılmamış. Hazır tarifleri canlı market fiyatlarıyla kullanmaya devam edebilirsiniz.',
      503,
      false,
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isRetryableStatusError(err: unknown): {
  retryable: boolean;
  is503: boolean;
  is429: boolean;
  isAuth: boolean;
} {
  const msg = err instanceof Error ? err.message : String(err);
  const is503 =
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.toLowerCase().includes('high demand') ||
    msg.toLowerCase().includes('temporarily unavailable');
  const is429 = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
  const isAuth =
    msg.includes('403') ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('API_KEY_INVALID');
  return {
    retryable: is503 || is429,
    is503,
    is429,
    isAuth,
  };
}

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new AiServiceUnavailableError('İstek iptal edildi.', 499, false));
      return;
    }
    const timer = setTimeout(() => {
      if (signal) signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    function onAbort() {
      clearTimeout(timer);
      reject(new AiServiceUnavailableError('İstek kullanıcı tarafından iptal edildi.', 499, false));
    }
    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true });
    }
  });
}

async function runWithTimeoutAndRetry<T>(
  operation: (attemptSignal: AbortSignal) => Promise<T>,
  externalSignal?: AbortSignal,
): Promise<T> {
  const maxAttempts = 1 + RETRY_DELAYS_MS.length; // 1 initial + 3 retries (2s, 5s, 10s)

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (externalSignal?.aborted) {
      throw new AiServiceUnavailableError('İstek kullanıcı tarafından iptal edildi.', 499, false);
    }

    const attemptController = new AbortController();
    const timeoutId = setTimeout(() => attemptController.abort(), 20000);
    const onExternalAbort = () => attemptController.abort();

    if (externalSignal) {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }

    try {
      const result = await Promise.race([
        operation(attemptController.signal),
        new Promise<never>((_, reject) => {
          attemptController.signal.addEventListener(
            'abort',
            () => {
              reject(
                new AiServiceUnavailableError(
                  externalSignal?.aborted
                    ? 'İstek kullanıcı tarafından iptal edildi.'
                    : 'Yapay zekâ servisi zaman aşımına uğradı.',
                  externalSignal?.aborted ? 499 : 504,
                  !externalSignal?.aborted,
                ),
              );
            },
            { once: true },
          );
        }),
      ]);
      clearTimeout(timeoutId);
      if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);
      return result;
    } catch (err) {
      clearTimeout(timeoutId);
      if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);

      if (externalSignal?.aborted) {
        throw new AiServiceUnavailableError('İstek kullanıcı tarafından iptal edildi.', 499, false);
      }

      const info = isRetryableStatusError(err);
      if (info.isAuth) {
        throw new AiServiceUnavailableError(
          'API anahtarı geçersiz veya yetkisiz. Settings > Secrets bölümünü kontrol edin.',
          403,
          false,
        );
      }

      const hasMoreRetries = attempt < RETRY_DELAYS_MS.length;
      if (info.retryable && hasMoreRetries) {
        const waitMs = RETRY_DELAYS_MS[attempt];
        await sleepWithAbort(waitMs, externalSignal);
        continue;
      }

      if (info.is503) {
        throw new AiServiceUnavailableError(
          'Özel tarif oluşturan yapay zekâ servisi şu an yoğun olduğu için 3 denemenin ardından yanıt alınamadı. Hazır tarifleri canlı market fiyatlarıyla hemen kullanabilir veya kısa bir süre sonra tekrar deneyebilirsiniz.',
          503,
          true,
        );
      }
      if (info.is429) {
        throw new AiServiceUnavailableError(
          'Yapay zekâ istek kotası geçici olarak dolu. Hazır tarifleri canlı market fiyatlarıyla kotasız kullanabilirsiniz.',
          429,
          true,
        );
      }

      throw new AiServiceUnavailableError(
        'Özel tarif oluşturulurken beklenmeyen bir sunucu hatası oluştu. Hazır tarifleri canlı fiyatlarla kullanmaya devam edebilirsiniz.',
        500,
        false,
      );
    }
  }

  throw new AiServiceUnavailableError(
    'Yapay zekâ servisine şu an ulaşılamıyor.',
    503,
    true,
  );
}

function extractJsonObject<T>(rawText: string | undefined): T {
  if (!rawText) {
    throw new Error('Model boş yanıt döndürdü.');
  }
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1) {
    throw new Error('Geçerli tarif JSON yapısı alınamadı.');
  }
  return JSON.parse(candidate.slice(start, end + 1)) as T;
}

function normalizeUnit(u: string | undefined): IngredientUnit {
  const lower = (u || '').toLowerCase().trim();
  if (lower === 'ml' || lower === 'l' || lower === 'lt') return 'ml';
  if (lower === 'adet' || lower === 'tane') return 'adet';
  return 'g';
}

export async function generateCustomRecipeBlueprintsWithAi(params: {
  mealType: MealType;
  preferences: string[];
  pantryNote: string;
  signal?: AbortSignal;
}): Promise<RecipeBlueprint[]> {
  const { mealType, preferences, pantryNote, signal } = params;
  const mealLabelMap: Record<MealType, string> = {
    kahvalti: 'Kahvaltı',
    ogle: 'Öğle Yemeği',
    aksam: 'Akşam Yemeği',
  };

  const ai = getAiClient();
  const prompt = `Sen Türk mutfağı şefisin. SADECE tarif adları, malzemeler (1 kişilik miktar) ve yapılış adımlarını üret. Fiyat veya TL tutarı YAZMA; fiyatlar ayrı bir sistemden gerçek market API'si ile hesaplanacaktır.

İstek:
- Öğün: ${mealLabelMap[mealType]}
- Tercihler: ${preferences.length > 0 ? preferences.join(', ') : 'Ev yemeği'}
- Özel istek / evdeki malzemeler: ${pantryNote || 'Genel'}

Yanıtı sadece şu JSON şemasında döndür (3 tarif):
{
  "recipes": [
    {
      "id": "ai-tarif-1",
      "title": "Tarif Adı",
      "prepMinutes": 25,
      "caloriesPerServing": 400,
      "summary": "1-2 cümlelik özet.",
      "tags": ["Ekonomik"],
      "ingredients": [
        {
          "name": "Malzeme adı",
          "amountPerServing": 100,
          "unit": "g",
          "searchKeywords": ["market araması için sade anahtar kelime", "alternatif kelime"]
        }
      ],
      "steps": ["1. adım", "2. adım"]
    }
  ]
}
Kurallar:
- unit yalnızca "g", "ml" veya "adet" olabilir.
- searchKeywords Türkiye süpermarketlerinde arama yapılacak sade Türkçe ürün adları olmalı (ör. ["dana kıyma", "kıyma"], ["domates"], ["yumurta"]).`;

  const response = await runWithTimeoutAndRetry(
    async () =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }),
    signal,
  );

  const parsed = extractJsonObject<{
    recipes?: Array<{
      id?: string;
      title: string;
      prepMinutes?: number;
      caloriesPerServing?: number;
      summary?: string;
      tags?: string[];
      ingredients?: Array<{
        name: string;
        amountPerServing?: number;
        unit?: string;
        searchKeywords?: string[];
      }>;
      steps?: string[];
    }>;
  }>(response.text);

  return (parsed.recipes || []).slice(0, 3).map((r, idx) => ({
    id: r.id || `ai-${Date.now()}-${idx}`,
    title: r.title,
    mealType,
    prepMinutes: Number(r.prepMinutes) || 25,
    caloriesPerServing: Number(r.caloriesPerServing) || 380,
    summary: r.summary || '',
    tags: Array.isArray(r.tags) ? r.tags.slice(0, 4) : [],
    ingredients: (r.ingredients || []).map((ing) => ({
      name: ing.name,
      amountPerServing: Math.max(1, Number(ing.amountPerServing) || 50),
      unit: normalizeUnit(ing.unit),
      searchKeywords:
        Array.isArray(ing.searchKeywords) && ing.searchKeywords.length > 0
          ? ing.searchKeywords
          : [ing.name],
    })),
    steps: Array.isArray(r.steps) ? r.steps : [],
  }));
}
