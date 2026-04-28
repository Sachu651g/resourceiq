import 'dotenv/config';
import { initializeFirebase } from './config/firebase';
import { loadSecrets } from './config/secrets';
import app from './app';

const PORT = process.env.PORT || 8080;

async function start(): Promise<void> {
  try {
    // Initialize Firebase Admin SDK
    initializeFirebase();
    console.log('Firebase initialized');

    // Load secrets from Secret Manager (or env vars in dev)
    await loadSecrets();
    console.log('Secrets loaded');

    app.listen(PORT, () => {
      console.log(`ResourceIQ backend running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
