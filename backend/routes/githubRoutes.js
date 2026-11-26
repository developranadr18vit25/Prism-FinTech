
const express = require("express");

const router = express.Router();

const {
    connectGitHub,
    githubCallback,
    fetchRepositories,
    fetchPullRequests,
    fetchPullRequestDetails,
    fetchPullRequestFiles
} = require("../controllers/githubController");


router.get("/login", connectGitHub);

router.get("/callback", githubCallback);

router.get("/repositories", fetchRepositories);

router.get(
    "/repositories/:owner/:repo/pulls",
    fetchPullRequests
);

router.get(
    "/repositories/:owner/:repo/pulls/:pullNumber",
    fetchPullRequestDetails
);

router.get(
    "/repositories/:owner/:repo/pulls/:pullNumber/files",
    fetchPullRequestFiles
);


module.exports = router;
