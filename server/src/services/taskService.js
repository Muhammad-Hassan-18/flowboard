const taskModel = require('../models/taskModel');

class TaskService {
  async getAllTasks(userId, filters) {
    return taskModel.findAll(userId, filters);
  }

  async getTaskById(taskId, userId) {
    const task = await taskModel.findById(taskId, userId);
    if (!task) {
      const error = new Error('Task not found');
      error.statusCode = 404;
      throw error;
    }
    return task;
  }

  async getTodayTasks(userId) {
    return taskModel.findToday(userId);
  }

  async getUpcomingTasks(userId) {
    return taskModel.findUpcoming(userId);
  }

  async createTask(userId, taskData) {
    return taskModel.create(userId, taskData);
  }

  async updateTask(taskId, userId, updates) {
    const task = await taskModel.update(taskId, userId, updates);
    if (!task) {
      const error = new Error('Task not found');
      error.statusCode = 404;
      throw error;
    }
    return task;
  }

  async deleteTask(taskId, userId) {
    const result = await taskModel.delete(taskId, userId);
    if (!result) {
      const error = new Error('Task not found');
      error.statusCode = 404;
      throw error;
    }
    return result;
  }

  async getTaskStats(userId) {
    return taskModel.countByStatus(userId);
  }
}

module.exports = new TaskService();
