const notificationService = require('../services/notificationService');
const ApiResponse = require('../utils/apiResponse');

const notificationController = {
  async subscribe(req, res, next) {
    try {
      const { subscription } = req.body;
      if (!subscription || !subscription.endpoint) {
        return ApiResponse.badRequest(res, 'Valid push subscription object is required');
      }

      await notificationService.subscribe(req.user.id, subscription);
      return ApiResponse.success(res, null, 'Push notification subscription saved');
    } catch (error) {
      next(error);
    }
  },

  async unsubscribe(req, res, next) {
    try {
      await notificationService.unsubscribe(req.user.id);
      return ApiResponse.success(res, null, 'Push notification subscription removed');
    } catch (error) {
      next(error);
    }
  },
};

module.exports = notificationController;
