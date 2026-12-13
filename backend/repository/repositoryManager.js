

// here we are capturing a snapshot of the git repo using tarball api and cache it in a local follder and provide the path to the typescript complier for analysis
const fs = require("fs");
const path = require("path");
const os = require("os");
const { execFile } = require("child_process");
const { promisify } = require("util");

const runCommand = promisify(execFile);

const CACHE_DIR = path.join(__dirname, "..", ".cache", "repositories");

function validatePart(value, name) {
    if (!value || !/^[a-zA-Z0-9._-]+$/.test(value)) {
        throw new Error(`Invalid ${name}`);
    }
}

async function getRepositorySnapshot({ owner, repo, sha, token }) {
    validatePart(owner, "owner");
    validatePart(repo, "repo");
    validatePart(sha, "commit SHA");

    const targetPath = path.join(CACHE_DIR, owner, repo, sha);

    if (fs.existsSync(targetPath)) {
        return targetPath;
    }

    const url = `https://api.github.com/repos/${owner}/${repo}/tarball/${sha}`;

    const headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "PRism"
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(url, { headers });

    if (!response.ok) {
        throw new Error(
            `GitHub tarball download failed: ${response.status} ${response.statusText}`
        );
    }

    const archive = Buffer.from(await response.arrayBuffer());

    await fs.promises.mkdir(path.dirname(targetPath), {
        recursive: true
    });

    const temporaryPath = await fs.promises.mkdtemp(
        path.join(os.tmpdir(), "prism-repo-")
    );

    const archivePath = path.join(temporaryPath, "repository.tar.gz");
    const extractPath = path.join(temporaryPath, "extracted");

    try {
        await fs.promises.mkdir(extractPath);

        await fs.promises.writeFile(archivePath, archive);

        await runCommand("tar", [
            "-xzf",
            archivePath,
            "-C",
            extractPath,
            "--strip-components=1"
        ]);

        await fs.promises.mkdir(path.dirname(targetPath), {
            recursive: true
        });

        await fs.promises.rename(extractPath, targetPath);

        return targetPath;
    } finally {
        await fs.promises.rm(temporaryPath, {
            recursive: true,
            force: true
        });
    }
}


module.exports = {
    getRepositorySnapshot
};


getRepositorySnapshot({
    owner: "developranadr18vit25",
    repo: "JobX-Backend",
    sha: "b4f56a0cbc47036c01a7969b4ead55a0fa9fa77d"
})
    .then(repoPath => {
        console.log(repoPath);
    })
    .catch(error => {
        console.error(error);
    });
