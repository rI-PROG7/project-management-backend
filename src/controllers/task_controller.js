import { User } from "../models/user_model.js";
import { Project } from "../models/project_models.js";
import { ProjectMember } from "../models/projectmember_models.js";
import { ApiErrors } from "../utils/api-errors.js";
import { ApiResponse } from "../utils/api-response.js";
import { asyncHandler } from "../utils/async-handler.js";
import mongoose, { Mongoose } from "mongoose";
import {
  AvailabeTaskStatuses,
  AvailabeUserRole,
  UserRolesEnum,
} from "../utils/constants.js";
import { pipeline } from "node:stream";

const getTasks = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const project = await Project.findById(projectId);
  if (!project) {
    throw new ApiErrors(404, "Project not found");
  }
  const tasks = await Task.find({
    project: new Mongoose.Types.ObjectId(projectId),
  }).populate("assignedTo", "avatar username fullname");

  return res
    .status(201)
    .json(new ApiResponse(201, tasks, "Task fetched successfully"));
});

const createTasks = asyncHandler(async (req, res) => {
  const { title, description, assignedTo, status } = req.params;
  const { projectId } = req.params;
  const project = await Project.findById(projectId);
  if (!project) {
    throw new ApiErrors(404, "Project not found");
  }
  const files = req.files || [];
  files.map((file) => {
    return {
      url: `${process.env.SERVER_URL}/images/${file.originalname}`,
      mimetype: file.mimetype,
      size: file.size,
    };
  });
});

const getTasksById = asyncHandler(async (req, res) => {
  const { taskId } = req.params;
  const task = await Task.aggregate([
    {
      $match: {
        _id: new mongoose.Types.ObjectId(taskId),
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "assignedTo",
        foreignField: "_id",
        as: "assignedTo",
        pipeline: [
          {
            _id: 1,
            username: 1,
            lastname: 1,
            avatar: 1,
          },
        ],
      },
    },
    {
      $lookup: {
        from: "subtasks",
        localField: "_id",
        foreignField: "task",
        as: "subtasks",
        pipeline: [
          {
            $lookup: {
              from: "subtasks",
              localField: "_id",
              foreignField: "task",
              as: "subtasks",
              pipeline: [
                {
                  $project: {
                    _id: 1,
                    username: 1,
                    lastname: 1,
                    avatar,
                  },
                },
              ],
            },
          },
          {
            $addFields: {
              createdBy: {
                $arrayElemAt: ["$createdBy", 0],
              },
            },
          },
        ],
      },
    },
    {
      $addFields: {
        assignedTo: {
          $arrayElemAt: ["$assignedTo", 0],
        },
      },
    },
  ]);
  if (!task || task.length === 0) {
    throw new ApiError(404, "Task not found");
  }
  return res
    .status(200)
    .json(new ApiResponse(200, task[0], "Task fetched successfully"));
});

const updateTask = asyncHandler(async (req, res) => {});

const createSubTask = asyncHandler(async (req, res) => {});

const deleteSubTask = asyncHandler(async (req, res) => {});

export {
  getTasks,
  createSubTask,
  createTasks,
  getTasksById,
  updateTask,
  deleteSubTask,
};
