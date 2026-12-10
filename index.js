
require("dotenv").config();

const express = require("express");

const githubRoutes = require("./backend/routes/githubRoutes");

const app = express();

const cookieParser = require("cookie-parser");

app.use(cookieParser());
app.use(express.json());


app.get("/", (req, res) => {
    res.send("PRism Server is running!");
});

app.use("/api/github", githubRoutes);


app.listen(4000, () => {
    console.log("Server running on port 4000");
});
