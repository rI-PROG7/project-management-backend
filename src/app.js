import express from "express";
import cors from "cors";

const app = express();

app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static("public"));
app.use(cookieParser());

app.use(
  cors({
    origin: process.env.CORS_ORIGIN?.split(","),
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "POST"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

import healthcheckroutes from "./routes/healthcheckroutes.js";
import authroute from "./routes/authroute.js";
import cookieParser from "cookie-parser";
import projectRoutes from "./routes/project_routes.js";

app.use("/api/v1/healthcheck", healthcheckroutes);
app.use("/api/v1/auth", authroute);
app.use("/api/v1/projects", projectRoutes);

app.get("/", (req, res) => {
  res.send("Welcome to the app folder");
});
export default app;
