const taskService = require('../services/taskService');
const ApiResponse = require('../utils/apiResponse');

const taskController = {
  async getAll(req, res, next) {
    try {
      const result = await taskService.getAllTasks(req.user.id, req.query);
      return ApiResponse.success(res, result);
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const task = await taskService.getTaskById(req.params.id, req.user.id);
      return ApiResponse.success(res, { task });
    } catch (error) {
      next(error);
    }
  },

  async getToday(req, res, next) {
    try {
      const tasks = await taskService.getTodayTasks(req.user.id);
      return ApiResponse.success(res, { tasks });
    } catch (error) {
      next(error);
    }
  },

  async getUpcoming(req, res, next) {
    try {
      const tasks = await taskService.getUpcomingTasks(req.user.id);
      return ApiResponse.success(res, { tasks });
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const task = await taskService.createTask(req.user.id, req.body);
      return ApiResponse.created(res, { task }, 'Task created successfully');
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const task = await taskService.updateTask(req.params.id, req.user.id, req.body);
      return ApiResponse.success(res, { task }, 'Task updated successfully');
    } catch (error) {
      next(error);
    }
  },

  async delete(req, res, next) {
    try {
      await taskService.deleteTask(req.params.id, req.user.id);
      return ApiResponse.success(res, null, 'Task deleted successfully');
    } catch (error) {
      next(error);
    }
  },

  async restore(req, res, next) {
    try {
      const db = require('../config/db');
      const result = await db.query(
        "UPDATE tasks SET status = 'todo', completed_at = NULL, updated_at = NOW() WHERE id = $1 AND user_id = $2 RETURNING *",
        [req.params.id, req.user.id]
      );
      if (!result.rows[0]) {
        return ApiResponse.notFound(res, 'Task not found');
      }
      return ApiResponse.success(res, { task: result.rows[0] }, 'Task restored successfully');
    } catch (error) {
      next(error);
    }
  },
};

module.exports = taskController;
