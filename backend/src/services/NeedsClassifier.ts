import pLimit from 'p-limit';
import { GeminiService, GeminiError } from './GeminiService';
import { FirestoreService } from './FirestoreService';
import { BatchClassificationResult } from '../models';

const MAX_CONCURRENT = 50;

export class NeedsClassifier {
  private gemini: GeminiService;
  private firestore: FirestoreService;
  private limit = pLimit(MAX_CONCURRENT);

  constructor(gemini: GeminiService, firestore: FirestoreService) {
    this.gemini = gemini;
    this.firestore = firestore;
  }

  /**
   * Classifies a single need by ID.
   * Fetches the need from Firestore, calls Gemini, persists results.
   */
  async classifyNeed(needId: string): Promise<void> {
    const need = await this.firestore.getNeed(needId);
    if (!need) {
      console.warn(`NeedsClassifier: need ${needId} not found`);
      return;
    }

    try {
      const result = await this.gemini.classifyNeed({
        latitude: need.location.latitude,
        longitude: need.location.longitude,
        address: need.address,
        category: need.category,
        severityDescription: need.severityDescription,
        affectedPopulation: need.affectedPopulation,
      });

      if (result.isDuplicate && result.mergeWith) {
        // Merge: increment surviving need's population, mark this one as merged
        const survivingNeed = await this.firestore.getNeed(result.mergeWith);
        if (survivingNeed) {
          await this.firestore.updateNeed(result.mergeWith, {
            affectedPopulation: survivingNeed.affectedPopulation + need.affectedPopulation,
          });
        }
        await this.firestore.updateNeed(needId, {
          isDuplicate: true,
          mergedIntoId: result.mergeWith,
          status: 'merged',
          classificationStatus: 'classified',
          classificationReasoning: result.reasoning,
        });
      } else {
        // Normal classification
        await this.firestore.updateNeed(needId, {
          category: result.category,
          urgencyScore: result.urgencyScore,
          classificationReasoning: result.reasoning,
          classificationStatus: 'classified',
          isDuplicate: false,
        });

        // Append urgency timeline data point
        await this.firestore.appendUrgencyDataPoint(needId, result.urgencyScore);
      }

      // Append activity feed entry
      await this.firestore.appendActivityFeedEntry({
        type: 'need_classified',
        actorId: 'system',
        actorName: 'ResourceIQ AI',
        subjectId: needId,
        subjectType: 'need',
        description: `Need classified as ${result.category} with urgency score ${result.urgencyScore}`,
      });
    } catch (err) {
      console.error(`NeedsClassifier: classification failed for need ${needId}`, err);

      await this.firestore.updateNeed(needId, {
        classificationStatus: 'classification_failed',
      });

      // Create coordinator notification
      await this.firestore.createNotification({
        recipientId: need.createdBy,
        type: 'classification_failed',
        message: `AI classification failed for need "${need.severityDescription.substring(0, 50)}...". Please review manually.`,
        read: false,
      });
    }
  }

  /**
   * Classifies a batch of needs concurrently (max 50 at a time).
   */
  async classifyBatch(needIds: string[]): Promise<BatchClassificationResult> {
    const succeeded: string[] = [];
    const failed: string[] = [];
    let duplicatesMerged = 0;

    const tasks = needIds.map(id =>
      this.limit(async () => {
        const needBefore = await this.firestore.getNeed(id);
        await this.classifyNeed(id);
        const needAfter = await this.firestore.getNeed(id);

        if (needAfter?.classificationStatus === 'classified') {
          succeeded.push(id);
          if (needAfter.isDuplicate) duplicatesMerged++;
        } else if (needAfter?.classificationStatus === 'classification_failed') {
          failed.push(id);
        } else {
          // Still pending or unknown — count as succeeded if no error
          if (needBefore) succeeded.push(id);
        }
      })
    );

    await Promise.allSettled(tasks);

    return { succeeded, failed, duplicatesMerged };
  }
}
