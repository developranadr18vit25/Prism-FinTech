
const crypto = require("crypto");

const GITHUB_CONFIG = require("../config/github");

const {
    getRepositories,
    getPullRequests,
    getPullRequestDetails,
    getPullRequestFiles
} = require("../services/githubService");


// 1. Initiate GitHub OAuth

const connectGitHub = (req, res) => {

    const params = new URLSearchParams({
        client_id: GITHUB_CONFIG.clientId,
        redirect_uri: GITHUB_CONFIG.callbackUrl,
        scope: "repo"
    });

    res.redirect(
        `${GITHUB_CONFIG.authorizationUrl}?${params.toString()}`
    );
};


// 2. Handle GitHub OAuth callback

const githubCallback = async (req, res) => {

    try {

        const {code} = req.query;


        console.log("Code:", code);

        const response = await fetch(
            GITHUB_CONFIG.tokenUrl,
            {
                method: "POST",

                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    client_id: GITHUB_CONFIG.clientId,
                    client_secret: GITHUB_CONFIG.clientSecret,
                    code: code,
                    redirect_uri: GITHUB_CONFIG.callbackUrl
                })
            }
        );

        const data = await response.json();

        if (!response.ok || data.error || !data.access_token) {
            throw new Error("Failed to obtain GitHub access token");
        }

        const accessToken = data.access_token;

        res.json({
            "access_token": data.access_token
        })

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

};


// 3. Fetch user's repositories

const fetchRepositories = async (req, res) => {

    try {

        const accessToken = req.cookies.github_access_token;

        const repositories = await getRepositories(accessToken);

        res.status(200).json({
            success: true,
            data: repositories
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: error.message
        });

    }

};


// 4. Fetch repository pull requests

const fetchPullRequests = async (req, res) => {

    try {

        const { owner, repo } = req.params;

        const accessToken = req.cookies.github_access_token;

        const pullRequests = await getPullRequests(
            owner,
            repo,
            accessToken
        );

        res.status(200).json({
            success: true,
            data: pullRequests
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: error.message
        });

    }

};


// 5. Fetch particular PR details

const fetchPullRequestDetails = async (req, res) => {

    try {

        const { owner, repo, pullNumber } = req.params;

        const accessToken = req.cookies.github_access_token;

        const details = await getPullRequestDetails(
            owner,
            repo,
            pullNumber,
            accessToken
        );

        res.status(200).json({
            success: true,
            data: details
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: error.message
        });

    }

};


// 6. Fetch changed files and diffs

const fetchPullRequestFiles = async (req, res) => {

    try {

        const { owner, repo, pullNumber } = req.params;

        const accessToken = req.cookies.github_access_token;

        const files = await getPullRequestFiles(
            owner,
            repo,
            pullNumber,
            accessToken
        );

        res.status(200).json({
            success: true,
            data: files
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: error.message
        });

    }

};


module.exports = {
    connectGitHub,
    githubCallback,
    fetchRepositories,
    fetchPullRequests,
    fetchPullRequestDetails,
    fetchPullRequestFiles
};
