import dotenv from "dotenv/config";
import app from "./app.js";
import { connectdb } from "./db/database.js";

// dotenv.config({
//   path: "./.env",
// });

const port = process.env.PORT || 3000;

app.get("/", (req, res) => {
  res.send("Hello World ");
});

app.get("/insta", (req, res) => {
  res.send("This is an instagram page");
  console.log("This is just for reference");
});

connectdb()
  .then(() => {
    app.listen(port, () => {
      console.log(`Example app listening on : ${port}`);
    });
  })
  .catch((err) => {
    console.log("Mongo db connection error");
  });
