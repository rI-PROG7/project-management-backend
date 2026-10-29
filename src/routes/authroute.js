import { Router } from "express";
import {
  forgotPasswordRequest,
  getCurrentUser,
  refreshAccessToken,
  registerUser,
  resendEmailVerification,
  resetForgotPassword,
  changeCurrentPassword,
  userChangeCurrentPasswordValidate,
  userForgotPasswordValidator,
  userResetForgotPasswordValidator,
  verifyEmail,
} from "../controllers/authcontrollers.js";
import { validate } from "../middlewares/validator.js";
import { userRegisterValidator } from "../middlewares/index.js";
import { login } from "../controllers/authcontrollers.js";
import { userLoginValidator } from "../middlewares/index.js";
import { verifyJWT } from "../middlewares/authmiddleware.js";
import { logoutUser } from "../controllers/authcontrollers.js";
import { forgotPasswordMailgenContent } from "../utils/mail.js";

const router = Router();

// unsecured routes
router.route("/register").post(userRegisterValidator(), validate, registerUser);

router.route("/login").post(userLoginValidator(), validate, login);

router.route("/verify-email/:verificationToken").get(verifyEmail);

router.route("/refresh-token").post(refreshAccessToken);
router
  .route("/forgot-password")
  .post(userForgotPasswordValidator(), validate, forgotPasswordRequest);

router
  .route("/reset-password/:resetToken")
  .post(userResetForgotPasswordValidator(), validate, resetForgotPassword);

//secure routes

router.route("/logout").post(verifyJWT, logoutUser);
router.route("/current-user").get(verifyJWT, getCurrentUser);
router
  .route("/change-password")
  .post(
    verifyJWT,
    userChangeCurrentPasswordValidate(),
    validate,
    changeCurrentPassword,
  );

router
  .route("/resend-email-verification")
  .post(verifyJWT, resendEmailVerification);

export default router;
