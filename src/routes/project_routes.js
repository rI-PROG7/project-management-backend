import { Router } from "express";
import {
  forgotPasswordRequest,
  getCurrentUser,
  refreshAccessToken,
  registerUser,
  resendEmailVerification,
  resetForgotPassword,
  changeCurrentPassword,
  verifyEmail,
} from "../controllers/authcontrollers.js";
import { validate } from "../middlewares/validator.js";
import { login } from "../controllers/authcontrollers.js";
import {
  userForgotPasswordValidator,
  userLoginValidator,
  userRegisterValidator,
  userResetForgotPasswordValidator,
} from "../validators/index.js";
import {
  validateProjectPermissions,
  verifyJWT,
} from "../middlewares/authmiddleware.js";
import { logoutUser } from "../controllers/authcontrollers.js";
import { forgotPasswordMailgenContent } from "../utils/mail.js";
import {
  createProject,
  deleteMember,
  deleteProject,
  getProjectById,
  getProjects,
  updateMemberRole,
  updateProject,
  getProjectMembers,
} from "../controllers/project_controllers.js";
import { AvailabeUserRole, UserRolesEnum } from "../utils/constants.js";
import { createProjectValidator } from "../validators/index.js";

const router = Router();
router.use(verifyJWT);

router
  .route("/create")
  .get(getProjects)
  .post(createProjectValidator(), validate, createProject);

console.log(
  "Permission middleware:",
  typeof validateProjectPermissions(AvailabeUserRole),
);

console.log("getProjectById:", typeof getProjectById);

router
  .route("/:projectId")
  .get(validateProjectPermissions(AvailabeUserRole), getProjectById)
  .put(
    validateProjectPermissions([UserRolesEnum.ADMIN]),
    createProjectValidator(),
    validate,
    updateProject,
  )
  .delete(validateProjectPermissions([UserRolesEnum.ADMIN], deleteProject));

router
  .route("/:projectId/members")
  .get(validateProjectPermissions(AvailabeUserRole), getProjectMembers);

router
  .route("/:projectId/members/:userId")
  .put(validateProjectPermissions([UserRolesEnum.ADMIN]), updateMemberRole)
  .delete(validateProjectPermissions([UserRolesEnum.ADMIN]), deleteMember);

export default router;
