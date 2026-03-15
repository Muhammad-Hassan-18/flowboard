const webPush = require('web-push');
const notificationModel = require('../models/notificationModel');
const env = require('../config/env');

class NotificationService {
  constructor() {
    if (env.vapid.publicKey && env.vapid.privateKey) {
      webPush.setVapidDetails(
        env.vapid.email,
        env.vapid.publicKey,
        env.vapid.privateKey
      );
      this.isConfigured = true;
    } else {
      this.isConfigured = false;
      console.warn('VAPID keys not configured — push notifications disabled');
    }
  }

  async subscribe(userId, subscription) {
    return notificationModel.saveSubscription(userId, subscription);
  }

  async unsubscribe(userId) {
    return notificationModel.deleteSubscription(userId);
  }

  async sendNotification(subscription, payload) {
    if (!this.isConfigured) return;

    try {
      await webPush.sendNotification(
        typeof subscription === 'string' ? JSON.parse(subscription) : subscription,
        JSON.stringify(payload)
      );
    } catch (error) {
      if (error.statusCode === 410 || error.statusCode === 404) {
        // Subscription expired or invalid — clean up
        console.log('Push subscription expired, removing...');
      } else {
        console.error('Push notification error:', error.message);
      }
    }
  }

  async checkAndNotifyDueTasks() {
    if (!this.isConfigured) return;

    try {
      const dueTasks = await notificationModel.getDueTasksForNotification();

      for (const task of dueTasks) {
        const payload = {
          title: '⏰ Task Reminder',
          body: `"${task.title}" is due ${task.due_time ? 'at ' + task.due_time : 'today'}!`,
          icon: '/icon-192.png',
          data: { taskId: task.id },
        };

        await this.sendNotification(task.subscription, payload);
      }
    } catch (error) {
      console.error('Error checking due tasks:', error.message);
    }
  }
}

module.exports = new NotificationService();
