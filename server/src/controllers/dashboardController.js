const taskModel = require('../models/taskModel');
const projectModel = require('../models/projectModel');
const habitModel = require('../models/habitModel');
const ApiResponse = require('../utils/apiResponse');

const dashboardController = {
  async getDashboard(req, res, next) {
    try {
      const userId = req.user.id;

      // Run all queries in parallel for performance
      const [
        todayTasks,
        upcomingTasks,
        taskStats,
        projects,
        habits,
        productivityStats,
        topStreaks,
      ] = await Promise.all([
        taskModel.findToday(userId),
        taskModel.findUpcoming(userId),
        taskModel.countByStatus(userId),
        projectModel.findAll(userId),
        habitModel.findAll(userId),
        taskModel.getProductivityStats(userId),
        habitModel.getTopStreaks(userId),
      ]);

      // Calculate summary stats
      const stats = {
        todo: 0,
        in_progress: 0,
        done: 0,
        missed: 0,
      };
      taskStats.forEach((s) => {
        stats[s.status] = s.count;
      });

      // Productivity score: (completed / total due today) * 100
      const productivityScore = productivityStats.total_due_today > 0
        ? Math.round((productivityStats.completed_today / productivityStats.total_due_today) * 100)
        : 100;

      const dashboard = {
        today: {
          tasks: todayTasks,
          count: todayTasks.length,
        },
        upcoming: {
          tasks: upcomingTasks,
          count: upcomingTasks.length,
        },
        stats,
        productivity: {
          score: productivityScore,
          completed_today: productivityStats.completed_today,
          total_due_today: productivityStats.total_due_today,
          most_productive_day: productivityStats.most_productive_day,
        },
        projects: projects.slice(0, 5),
        habits: {
          list: habits,
          completedToday: habits.filter((h) => h.completed_today).length,
          total: habits.length,
          topStreaks,
        },
      };

      return ApiResponse.success(res, { dashboard });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = dashboardController;
