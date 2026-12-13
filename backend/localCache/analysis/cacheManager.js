

// basically storing the code graph and the function code for a particular repo commit SHA
const fs = require("fs");
const path = require("path");

const CACHE_DIR = path.join(__dirname, "..", ".cache", "analysis");

function getCachePath(owner, repo, sha) {
    return path.join(CACHE_DIR, owner, repo, `${sha}.json`);
}

async function loadAnalysis(owner, repo, sha) {
    const cachePath = getCachePath(owner, repo, sha);

    if (!fs.existsSync(cachePath)) {
        return null;
    }

    const content = await fs.promises.readFile(cachePath, "utf-8");

    return JSON.parse(content);
}

async function saveAnalysis(owner, repo, sha, analysis) {   // analysis is provided by prism workflow
    const cachePath = getCachePath(owner, repo, sha);

    await fs.promises.mkdir(path.dirname(cachePath), {
        recursive: true
    });

    const temporaryPath = `${cachePath}.tmp`;

    await fs.promises.writeFile(
        temporaryPath,
        JSON.stringify(analysis)
    );

    await fs.promises.rename(temporaryPath, cachePath);
}

module.exports = {
    loadAnalysis,
    saveAnalysis
};
