const projectService = require('../services/projectService');
const ApiResponse = require('../utils/apiResponse');

const projectController = {
  async getAll(req, res, next) {
    try {
      const projects = await projectService.getAllProjects(req.user.id, req.query);
      return ApiResponse.success(res, { projects });
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const project = await projectService.getProjectById(req.params.id, req.user.id);
      return ApiResponse.success(res, { project });
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const project = await projectService.createProject(req.user.id, req.body);
      return ApiResponse.created(res, { project }, 'Project created successfully');
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const result = await projectService.updateProject(req.params.id, req.user.id, req.body);
      const message = result.all_tasks_done
        ? 'Project updated — all tasks are done! Consider marking it complete.'
        : 'Project updated successfully';
      return ApiResponse.success(res, { project: result }, message);
    } catch (error) {
      next(error);
    }
  },

  async archive(req, res, next) {
    try {
      const project = await projectService.archiveProject(req.params.id, req.user.id);
      return ApiResponse.success(res, { project }, 'Project archived successfully');
    } catch (error) {
      next(error);
    }
  },

  async checkComplete(req, res, next) {
    try {
      const allDone = await projectService.checkAllTasksDone(req.params.id, req.user.id);
      return ApiResponse.success(res, { all_tasks_done: allDone });
    } catch (error) {
      next(error);
    }
  },

  async delete(req, res, next) {
    try {
      await projectService.deleteProject(req.params.id, req.user.id);
      return ApiResponse.success(res, null, 'Project deleted successfully');
    } catch (error) {
      next(error);
    }
  },
};

module.exports = projectController;
