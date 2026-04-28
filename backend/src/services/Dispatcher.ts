import sgMail from '@sendgrid/mail';
import twilio from 'twilio';
import { FirestoreService } from './FirestoreService';
import { DispatchResult } from '../models';
import { getSecrets } from '../config/secrets';

const MAX_ATTEMPTS = 3;
const RETRY_DELAYS_MS = [0, 5000, 25000];

export class Dispatcher {
  private firestore: FirestoreService;

  constructor(firestore: FirestoreService) {
    this.firestore = firestore;
  }

  async dispatchVolunteer(volunteerId: string, taskId: string): Promise<DispatchResult> {
    const [volunteer, task] = await Promise.all([
      this.firestore.getVolunteer(volunteerId),
      this.firestore.getTask(taskId),
    ]);

    if (!volunteer || !task) {
      throw new Error(`Volunteer ${volunteerId} or Task ${taskId} not found`);
    }

    const need = await this.firestore.getNeed(task.needId);
    if (!need) throw new Error(`Need ${task.needId} not found`);

    const result: DispatchResult = {
      emailSent: false,
      smsSent: false,
      emailAttempts: 0,
      smsAttempts: 0,
    };

    // Send email notification
    const emailBody = this.buildEmailBody(volunteer.fullName, need);
    const emailSuccess = await this.sendWithRetry(
      () => this.sendEmail(volunteer.email, emailBody),
      MAX_ATTEMPTS
    );
    result.emailSent = emailSuccess.success;
    result.emailAttempts = emailSuccess.attempts;

    // Send SMS if phone number configured
    if (volunteer.phoneNumber) {
      const smsBody = this.buildSmsBody(need);
      const smsSuccess = await this.sendWithRetry(
        () => this.sendSms(volunteer.phoneNumber!, smsBody),
        MAX_ATTEMPTS
      );
      result.smsSent = smsSuccess.success;
      result.smsAttempts = smsSuccess.attempts;
    }

    // Update task notification status
    if (result.emailSent) {
      // Mark notification as sent via FirestoreService
      await this.firestore.updateTaskNotificationStatus(taskId, 'sent');
    } else {
      // Write failure notification
      await this.firestore.createNotification({
        recipientId: need.createdBy,
        type: 'dispatch_failed',
        message: `Failed to notify volunteer ${volunteer.fullName} for task ${taskId} after ${MAX_ATTEMPTS} attempts.`,
        read: false,
      });
    }

    return result;
  }

  private async sendWithRetry(
    fn: () => Promise<void>,
    maxAttempts: number
  ): Promise<{ success: boolean; attempts: number }> {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (attempt > 0) {
        await this.sleep(RETRY_DELAYS_MS[attempt] || 25000);
      }
      try {
        await fn();
        return { success: true, attempts: attempt + 1 };
      } catch (err) {
        console.warn(`Dispatch attempt ${attempt + 1} failed:`, err);
      }
    }
    return { success: false, attempts: maxAttempts };
  }

  private async sendEmail(to: string, body: { subject: string; text: string; html: string }): Promise<void> {
    const secrets = getSecrets();
    sgMail.setApiKey(secrets.sendgridApiKey);
    await sgMail.send({
      to,
      from: 'dispatch@resourceiq.app',
      subject: body.subject,
      text: body.text,
      html: body.html,
    });
  }

  private async sendSms(to: string, message: string): Promise<void> {
    const secrets = getSecrets();
    const client = twilio(secrets.twilioAccountSid, secrets.twilioAuthToken);
    await client.messages.create({
      body: message,
      from: secrets.twilioPhoneNumber,
      to,
    });
  }

  private buildEmailBody(volunteerName: string, need: any): { subject: string; text: string; html: string } {
    const subject = `[ResourceIQ] New Task Assignment — ${need.category} (Urgency: ${need.urgencyScore}/100)`;
    const text = `
Hello ${volunteerName},

You have been matched to a community task that needs your help.

TASK DETAILS:
- Category: ${need.category}
- Urgency Level: ${need.urgencyScore}/100 (${need.urgencyBand.toUpperCase()})
- Description: ${need.severityDescription}
- Location: ${need.address || `${need.location.latitude}, ${need.location.longitude}`}
- People Affected: ${need.affectedPopulation}

Please log in to ResourceIQ to accept or decline this task.

Thank you for your service,
ResourceIQ Platform
    `.trim();

    const html = `
<h2>New Task Assignment</h2>
<p>Hello <strong>${volunteerName}</strong>,</p>
<p>You have been matched to a community task that needs your help.</p>
<table border="1" cellpadding="8" style="border-collapse:collapse;">
  <tr><td><strong>Category</strong></td><td>${need.category}</td></tr>
  <tr><td><strong>Urgency</strong></td><td>${need.urgencyScore}/100</td></tr>
  <tr><td><strong>Description</strong></td><td>${need.severityDescription}</td></tr>
  <tr><td><strong>Location</strong></td><td>${need.address || `${need.location.latitude}, ${need.location.longitude}`}</td></tr>
  <tr><td><strong>People Affected</strong></td><td>${need.affectedPopulation}</td></tr>
</table>
<p>Please log in to ResourceIQ to accept or decline this task.</p>
    `;

    return { subject, text, html };
  }

  private buildSmsBody(need: any): string {
    return `[ResourceIQ] New task: ${need.category} (Urgency ${need.urgencyScore}/100) at ${need.address || 'see app'}. Log in to accept.`;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
