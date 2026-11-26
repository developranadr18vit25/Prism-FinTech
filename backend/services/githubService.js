
const GITHUB_CONFIG = require("../config/github");

const githubRequest = async (endpoint, accessToken) => {

    const response = await fetch(
        `${GITHUB_CONFIG.apiUrl}${endpoint}`,
        {
            headers: {
                Authorization: `Bearer ${accessToken}`,
                Accept: "application/vnd.github+json",
                "X-GitHub-Api-Version": "2022-11-28"
            }
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || "GitHub API request failed"
        );
    }

    return data;
};



const getRepositories = async (accessToken) => {

    return await githubRequest(
        "/user/repos?sort=updated&per_page=100",
        accessToken
    );

};


// 2. Get all pull requests of a repository

const getPullRequests = async (
    owner,
    repo,
    accessToken
) => {

    return await githubRequest(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls?state=open&per_page=100`,
        accessToken
    );

};


// 3. Get details of a particular PR

const getPullRequestDetails = async (
    owner,
    repo,
    pullNumber,
    accessToken
) => {

    return await githubRequest(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls/${pullNumber}`,
        accessToken
    );

};


// 4. Get changed files and their diffs

const getPullRequestFiles = async (
    owner,
    repo,
    pullNumber,
    accessToken
) => {

    return await githubRequest(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls/${pullNumber}/files?per_page=100`,
        accessToken
    );

};


module.exports = {
    getRepositories,
    getPullRequests,
    getPullRequestDetails,
    getPullRequestFiles
};
