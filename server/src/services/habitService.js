const habitModel = require('../models/habitModel');

class HabitService {
  async getAllHabits(userId) {
    return habitModel.findAll(userId);
  }

  async getHabitById(habitId, userId) {
    const habit = await habitModel.findById(habitId, userId);
    if (!habit) {
      const error = new Error('Habit not found');
      error.statusCode = 404;
      throw error;
    }
    return habit;
  }

  async createHabit(userId, habitData) {
    return habitModel.create(userId, habitData);
  }

  async updateHabit(habitId, userId, updates) {
    const habit = await habitModel.update(habitId, userId, updates);
    if (!habit) {
      const error = new Error('Habit not found');
      error.statusCode = 404;
      throw error;
    }
    return habit;
  }

  async deleteHabit(habitId, userId) {
    const result = await habitModel.delete(habitId, userId);
    if (!result) {
      const error = new Error('Habit not found');
      error.statusCode = 404;
      throw error;
    }
    return result;
  }

  async toggleHabit(habitId, userId, note = null) {
    await this.getHabitById(habitId, userId);
    return habitModel.toggleLog(habitId, userId, note);
  }

  async getHabitLogs(habitId, userId) {
    await this.getHabitById(habitId, userId);
    return habitModel.getLogs(habitId, userId, 90);
  }

  async getCompletionHistory(habitId, userId) {
    await this.getHabitById(habitId, userId);
    return habitModel.getCompletionHistory(habitId, userId);
  }

  async getWeeklyReport(userId) {
    return habitModel.getWeeklyReport(userId);
  }

  async getTopStreaks(userId) {
    return habitModel.getTopStreaks(userId);
  }
}

module.exports = new HabitService();
