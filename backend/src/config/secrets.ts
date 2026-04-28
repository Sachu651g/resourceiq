import { SecretManagerServiceClient } from '@google-cloud/secret-manager';

export interface Secrets {
  geminiApiKey: string;
  sendgridApiKey: string;
  twilioAccountSid: string;
  twilioAuthToken: string;
  twilioPhoneNumber: string;
}

let cachedSecrets: Secrets | null = null;

async function getSecret(client: SecretManagerServiceClient, projectId: string, secretName: string): Promise<string> {
  const name = `projects/${projectId}/secrets/${secretName}/versions/latest`;
  const [version] = await client.accessSecretVersion({ name });
  const payload = version.payload?.data;
  if (!payload) throw new Error(`Secret ${secretName} has no payload`);
  return typeof payload === 'string' ? payload : Buffer.from(payload).toString('utf8');
}

export async function loadSecrets(): Promise<Secrets> {
  if (cachedSecrets) return cachedSecrets;

  // In development, fall back to environment variables
  if (process.env.NODE_ENV !== 'production' && !process.env.USE_SECRET_MANAGER) {
    cachedSecrets = {
      geminiApiKey: process.env.GEMINI_API_KEY || '',
      sendgridApiKey: process.env.SENDGRID_API_KEY || '',
      twilioAccountSid: process.env.TWILIO_ACCOUNT_SID || '',
      twilioAuthToken: process.env.TWILIO_AUTH_TOKEN || '',
      twilioPhoneNumber: process.env.TWILIO_PHONE_NUMBER || '',
    };
    return cachedSecrets;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error('FIREBASE_PROJECT_ID environment variable is required');

  const client = new SecretManagerServiceClient();

  const [geminiApiKey, sendgridApiKey, twilioAccountSid, twilioAuthToken, twilioPhoneNumber] =
    await Promise.all([
      getSecret(client, projectId, 'GEMINI_API_KEY'),
      getSecret(client, projectId, 'SENDGRID_API_KEY'),
      getSecret(client, projectId, 'TWILIO_ACCOUNT_SID'),
      getSecret(client, projectId, 'TWILIO_AUTH_TOKEN'),
      getSecret(client, projectId, 'TWILIO_PHONE_NUMBER'),
    ]);

  cachedSecrets = { geminiApiKey, sendgridApiKey, twilioAccountSid, twilioAuthToken, twilioPhoneNumber };
  return cachedSecrets;
}

export function getSecrets(): Secrets {
  if (!cachedSecrets) throw new Error('Secrets not loaded. Call loadSecrets() first.');
  return cachedSecrets;
}
