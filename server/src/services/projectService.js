const projectModel = require('../models/projectModel');

class ProjectService {
  async getAllProjects(userId, filters = {}) {
    return projectModel.findAll(userId, filters);
  }

  async getProjectById(projectId, userId) {
    const project = await projectModel.findByIdWithTasks(projectId, userId);
    if (!project) {
      const error = new Error('Project not found');
      error.statusCode = 404;
      throw error;
    }
    return project;
  }

  async createProject(userId, projectData) {
    return projectModel.create(userId, projectData);
  }

  async updateProject(projectId, userId, updates) {
    const project = await projectModel.update(projectId, userId, updates);
    if (!project) {
      const error = new Error('Project not found');
      error.statusCode = 404;
      throw error;
    }
    // Check if all tasks are done — suggest completion
    const allDone = await projectModel.checkAllTasksDone(projectId, userId);
    return { ...project, all_tasks_done: allDone };
  }

  async archiveProject(projectId, userId) {
    const project = await projectModel.archive(projectId, userId);
    if (!project) {
      const error = new Error('Project not found');
      error.statusCode = 404;
      throw error;
    }
    return project;
  }

  async checkAllTasksDone(projectId, userId) {
    return projectModel.checkAllTasksDone(projectId, userId);
  }

  async deleteProject(projectId, userId) {
    const result = await projectModel.delete(projectId, userId);
    if (!result) {
      const error = new Error('Project not found');
      error.statusCode = 404;
      throw error;
    }
    return result;
  }
}

module.exports = new ProjectService();
