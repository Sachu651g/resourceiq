import { Storage } from '@google-cloud/storage';
import path from 'path';

const BUCKET_NAME = process.env.GCS_BUCKET_NAME || 'resourceiq-uploads';

export class StorageService {
  private storage: Storage;
  private bucketName: string;

  constructor() {
    this.storage = new Storage();
    this.bucketName = BUCKET_NAME;
  }

  /**
   * Uploads a file buffer to Google Cloud Storage.
   * Returns the GCS URI (gs://bucket/filename).
   */
  async uploadFile(buffer: Buffer, filename: string, contentType: string): Promise<string> {
    const bucket = this.storage.bucket(this.bucketName);
    const timestamp = Date.now();
    const safeName = `${timestamp}-${path.basename(filename)}`;
    const file = bucket.file(safeName);

    await file.save(buffer, {
      metadata: { contentType },
      resumable: false,
    });

    return `gs://${this.bucketName}/${safeName}`;
  }

  /**
   * Downloads a file from GCS by its URI (gs://bucket/filename).
   */
  async downloadFile(gcsUri: string): Promise<Buffer> {
    const { bucketName, fileName } = this.parseGcsUri(gcsUri);
    const bucket = this.storage.bucket(bucketName);
    const file = bucket.file(fileName);
    const [contents] = await file.download();
    return contents;
  }

  /**
   * Deletes a file from GCS by its URI.
   */
  async deleteFile(gcsUri: string): Promise<void> {
    const { bucketName, fileName } = this.parseGcsUri(gcsUri);
    const bucket = this.storage.bucket(bucketName);
    await bucket.file(fileName).delete();
  }

  private parseGcsUri(gcsUri: string): { bucketName: string; fileName: string } {
    const withoutScheme = gcsUri.replace('gs://', '');
    const slashIndex = withoutScheme.indexOf('/');
    if (slashIndex === -1) {
      throw new Error(`Invalid GCS URI: ${gcsUri}`);
    }
    return {
      bucketName: withoutScheme.substring(0, slashIndex),
      fileName: withoutScheme.substring(slashIndex + 1),
    };
  }
}
