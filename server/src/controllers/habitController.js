const habitService = require('../services/habitService');
const ApiResponse = require('../utils/apiResponse');

const habitController = {
  async getAll(req, res, next) {
    try {
      const habits = await habitService.getAllHabits(req.user.id);
      return ApiResponse.success(res, { habits });
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const habit = await habitService.createHabit(req.user.id, req.body);
      return ApiResponse.created(res, { habit }, 'Habit created successfully');
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const habit = await habitService.updateHabit(req.params.id, req.user.id, req.body);
      return ApiResponse.success(res, { habit }, 'Habit updated successfully');
    } catch (error) {
      next(error);
    }
  },

  async delete(req, res, next) {
    try {
      await habitService.deleteHabit(req.params.id, req.user.id);
      return ApiResponse.success(res, null, 'Habit deleted successfully');
    } catch (error) {
      next(error);
    }
  },

  async toggle(req, res, next) {
    try {
      const note = req.body?.note || null;
      const result = await habitService.toggleHabit(req.params.id, req.user.id, note);
      return ApiResponse.success(res, result, result.completed ? 'Habit completed!' : 'Habit unchecked');
    } catch (error) {
      next(error);
    }
  },

  async getLogs(req, res, next) {
    try {
      const logs = await habitService.getHabitLogs(req.params.id, req.user.id);
      return ApiResponse.success(res, { logs });
    } catch (error) {
      next(error);
    }
  },

  async getHistory(req, res, next) {
    try {
      const history = await habitService.getCompletionHistory(req.params.id, req.user.id);
      return ApiResponse.success(res, { history });
    } catch (error) {
      next(error);
    }
  },

  async getWeeklyReport(req, res, next) {
    try {
      const report = await habitService.getWeeklyReport(req.user.id);
      return ApiResponse.success(res, { report });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = habitController;
