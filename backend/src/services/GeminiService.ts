import { GoogleGenerativeAI, GenerativeModel, HarmCategory, HarmBlockThreshold } from '@google/generative-ai';
import { getSecrets } from '../config/secrets';
import {
  RawNeed,
  Need,
  ClassificationResult,
  ChatMessage,
  ChatContext,
  ImpactMetrics,
  NeedCategory,
} from '../models';

const MODEL_NAME = 'gemini-1.5-pro';
const CLASSIFICATION_TIMEOUT_MS = 10_000;

const SAFETY_SETTINGS = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
];

const VALID_CATEGORIES: NeedCategory[] = [
  'Food', 'Medical', 'Education', 'Shelter',
  'Mental Health', 'Infrastructure', 'Employment',
];

export class GeminiError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = 'GeminiError';
  }
}

export class GeminiService {
  private model: GenerativeModel;

  constructor() {
    const secrets = getSecrets();
    const genAI = new GoogleGenerativeAI(secrets.geminiApiKey);
    this.model = genAI.getGenerativeModel({
      model: MODEL_NAME,
      safetySettings: SAFETY_SETTINGS,
    });
  }

  // ─── Call 1: Needs Classification ─────────────────────────────────────────

  async classifyNeed(need: RawNeed): Promise<ClassificationResult> {
    const prompt = `You are a disaster relief coordinator AI. Analyze this community need and return ONLY a valid JSON object (no markdown, no code blocks) with exactly these fields:
{
  "category": one of ["Food","Medical","Education","Shelter","Mental Health","Infrastructure","Employment"],
  "urgencyScore": integer 0-100,
  "reasoning": "one sentence explanation",
  "isDuplicate": false,
  "mergeWith": null
}

Community need:
- Description: ${need.severityDescription}
- Category hint: ${need.category || 'unknown'}
- Affected population: ${need.affectedPopulation}
- Location: lat ${need.latitude}, lng ${need.longitude}`;

    return this.withRetry(() => this.callClassify(prompt), 'classifyNeed');
  }

  private async callClassify(prompt: string): Promise<ClassificationResult> {
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new GeminiError('Classification timed out after 10s')), CLASSIFICATION_TIMEOUT_MS)
    );

    const callPromise = this.model.generateContent(prompt);
    const result = await Promise.race([callPromise, timeoutPromise]);
    const text = result.response.text().trim();

    let parsed: unknown;
    try {
      // Strip markdown code fences if present
      const clean = text.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
      parsed = JSON.parse(clean);
    } catch {
      throw new GeminiError(`Failed to parse classification response as JSON: ${text.substring(0, 200)}`);
    }

    return this.validateClassificationResult(parsed);
  }

  private validateClassificationResult(parsed: unknown): ClassificationResult {
    if (typeof parsed !== 'object' || parsed === null) {
      throw new GeminiError('Classification response is not an object');
    }
    const obj = parsed as Record<string, unknown>;

    const category = obj['category'] as NeedCategory;
    if (!VALID_CATEGORIES.includes(category)) {
      // Default to most common category if invalid
      obj['category'] = 'Food';
    }

    const urgencyScore = Number(obj['urgencyScore']);
    if (isNaN(urgencyScore) || urgencyScore < 0 || urgencyScore > 100) {
      throw new GeminiError(`Invalid urgencyScore: ${obj['urgencyScore']}`);
    }

    return {
      category: obj['category'] as NeedCategory,
      urgencyScore: Math.round(urgencyScore),
      reasoning: String(obj['reasoning'] || ''),
      isDuplicate: Boolean(obj['isDuplicate']),
      mergeWith: obj['mergeWith'] ? String(obj['mergeWith']) : undefined,
    };
  }

  // ─── Call 2: Community Situation Brief ────────────────────────────────────

  async generateSituationBrief(needs: Need[]): Promise<string> {
    if (needs.length === 0) return '';

    const topNeeds = [...needs]
      .sort((a, b) => b.urgencyScore - a.urgencyScore)
      .slice(0, 10);

    const needsSummary = topNeeds
      .map((n, i) => `${i + 1}. [${n.category}] Score ${n.urgencyScore}: ${n.severityDescription} (${n.affectedPopulation} affected)`)
      .join('\n');

    const prompt = `Generate a 150-word executive situation brief for an NGO coordinator. Start with the most critical need. Be direct, data-driven, and action-oriented. Format as 3 paragraphs. Do not exceed 150 words.

Current community needs (sorted by urgency):
${needsSummary}`;

    try {
      const result = await this.model.generateContent(prompt);
      return result.response.text().trim();
    } catch (err) {
      throw new GeminiError('Failed to generate situation brief', err);
    }
  }

  // ─── Call 3: Chat Assistant (Streaming) ───────────────────────────────────

  async streamChatResponse(
    messages: ChatMessage[],
    context: ChatContext,
    onToken: (token: string) => void
  ): Promise<void> {
    const systemContext = `You are ResourceIQ Advisor, an AI assistant for NGO coordinators. You have access to current operational data.

CURRENT NEEDS SUMMARY:
${context.needsSummary}

VOLUNTEER ROSTER SUMMARY:
${context.volunteerRosterSummary}

Answer questions about resource allocation, volunteer deployment, and community needs. Be concise and actionable.`;

    // Build conversation history for Gemini
    const history = messages.slice(0, -1).map(msg => ({
      role: msg.role as 'user' | 'model',
      parts: [{ text: msg.content }],
    }));

    const lastMessage = messages[messages.length - 1];
    if (!lastMessage) throw new GeminiError('No messages provided');

    const chat = this.model.startChat({
      history: [
        { role: 'user', parts: [{ text: systemContext }] },
        { role: 'model', parts: [{ text: 'Understood. I am ready to assist with resource allocation and volunteer coordination.' }] },
        ...history,
      ],
    });

    try {
      const streamResult = await chat.sendMessageStream(lastMessage.content);
      for await (const chunk of streamResult.stream) {
        const token = chunk.text();
        if (token) onToken(token);
      }
    } catch (err) {
      throw new GeminiError('Streaming chat response failed', err);
    }
  }

  // ─── Call 4: Impact Report Narrative ──────────────────────────────────────

  async generateImpactNarrative(metrics: ImpactMetrics): Promise<string> {
    const categoryLines = Object.entries(metrics.categoryBreakdown)
      .filter(([, count]) => count > 0)
      .map(([cat, count]) => `  - ${cat}: ${count} tasks`)
      .join('\n');

    const prompt = `Generate a formatted markdown impact report narrative for an NGO. Be professional, data-driven, and donor-friendly.

MONTHLY IMPACT DATA (${metrics.year}-${String(metrics.month).padStart(2, '0')}):
- Total people helped: ${metrics.totalBeneficiaries}
- Tasks completed: ${metrics.totalTasksCompleted}
- Volunteer hours contributed: ${metrics.totalVolunteerHours.toFixed(1)}
- Category breakdown:
${categoryLines}

Format the report with:
1. An executive summary paragraph
2. Key achievements section with bullet points
3. A closing paragraph thanking volunteers and donors

Keep it under 400 words.`;

    try {
      const result = await this.model.generateContent(prompt);
      return result.response.text().trim();
    } catch (err) {
      throw new GeminiError('Failed to generate impact narrative', err);
    }
  }

  // ─── Retry Helper ─────────────────────────────────────────────────────────

  private async withRetry<T>(fn: () => Promise<T>, operation: string): Promise<T> {
    try {
      return await fn();
    } catch (firstErr) {
      console.warn(`GeminiService.${operation} failed on first attempt, retrying...`, firstErr);
      try {
        return await fn();
      } catch (secondErr) {
        throw new GeminiError(
          `GeminiService.${operation} failed after 2 attempts`,
          secondErr
        );
      }
    }
  }
}
