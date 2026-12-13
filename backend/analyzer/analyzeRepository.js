
const path = require("path");
const ts = require("typescript");

const { getRepositorySnapshot } = require("../repository/repositoryManager");
const { loadAnalysis, saveAnalysis } = require("../localCache/analysis");

function getFunctionName(node, sourceFile) {
    if (node.name) {
        return node.name.getText(sourceFile);
    }

    const parent = node.parent;

    if (ts.isVariableDeclaration(parent) && parent.name) {
        return parent.name.getText(sourceFile);
    }

    if (ts.isPropertyAssignment(parent)) {
        return parent.name.getText(sourceFile);
    }

    const line = sourceFile.getLineAndCharacterOfPosition(
        node.getStart(sourceFile)
    ).line + 1;

    return `anonymous@${line}`;
}

function isFunctionNode(node) {
    return (
        ts.isFunctionDeclaration(node) ||
        ts.isMethodDeclaration(node) ||
        ts.isConstructorDeclaration(node) ||
        ts.isGetAccessorDeclaration(node) ||
        ts.isSetAccessorDeclaration(node) ||
        ts.isFunctionExpression(node) ||
        ts.isArrowFunction(node)
    );
}

function buildRepositoryAnalysis(repoPath) {
    const files = ts.sys.readDirectory(
        repoPath,
        [".js", ".jsx", ".ts", ".tsx"],
        [
            "**/node_modules/**",
            "**/dist/**",
            "**/build/**",
            "**/.git/**",
            "**/.cache/**"
        ]
    );

    const program = ts.createProgram(files, {
        allowJs: true,
        checkJs: false,
        noEmit: true,
        skipLibCheck: true,
        target: ts.ScriptTarget.ES2020,
        module: ts.ModuleKind.CommonJS,
        moduleResolution: ts.ModuleResolutionKind.Node10
    });

    const checker = program.getTypeChecker();

    const repositoryFiles = new Set(
        files.map(file => path.resolve(file))
    );

    const sourceFiles = program.getSourceFiles().filter(sourceFile =>
        repositoryFiles.has(path.resolve(sourceFile.fileName))
    );

    const functions = {};
    const functionNodes = new Map();

    // First pass: identify every function in the repository.
    for (const sourceFile of sourceFiles) {
        function visit(node) {
            if (isFunctionNode(node)) {
                const relativePath = path
                    .relative(repoPath, sourceFile.fileName)
                    .split(path.sep)
                    .join("/");

                const name = getFunctionName(node, sourceFile);

                const startLine = sourceFile.getLineAndCharacterOfPosition(
                    node.getStart(sourceFile)
                ).line + 1;

                const endLine = sourceFile.getLineAndCharacterOfPosition(
                    node.getEnd()
                ).line + 1;

                const id = `${relativePath}::${name}@${startLine}`;

                functions[id] = {
                    file: relativePath,
                    name,
                    startLine,
                    endLine,
                    code: sourceFile.text.substring(
                        node.getStart(sourceFile),
                        node.getEnd()
                    )
                };

                functionNodes.set(node, id);
            }

            ts.forEachChild(node, visit);
        }

        visit(sourceFile);
    }

    // Map a resolved TypeScript declaration to our function ID.
    function findFunctionId(declaration) {
        let current = declaration;

        while (current) {
            if (functionNodes.has(current)) {
                return functionNodes.get(current);
            }

            current = current.parent;
        }

        return null;
    }

    const graph = {};

    // Initialize the graph.
    for (const id of Object.keys(functions)) {
        graph[id] = [];
    }

    // Second pass: identify function calls and build dependencies.
    for (const sourceFile of sourceFiles) {
        function visit(node, currentFunctionId) {
            let activeFunctionId = currentFunctionId;

            if (isFunctionNode(node)) {
                activeFunctionId = functionNodes.get(node);
            }

            if (activeFunctionId && ts.isCallExpression(node)) {
                try {
                    const signature = checker.getResolvedSignature(node);
                    const declaration = signature?.declaration;

                    if (declaration) {
                        const targetId = findFunctionId(declaration);

                        if (
                            targetId &&
                            targetId !== activeFunctionId &&
                            !graph[activeFunctionId].includes(targetId)
                        ) {
                            graph[activeFunctionId].push(targetId);
                        }
                    }
                } catch (error) {
                    // Ignore calls that TypeScript cannot resolve.
                }
            }

            // Do not include nested function calls in the outer function.
            for (const child of node.getChildren(sourceFile)) {
                if (
                    isFunctionNode(child) &&
                    child !== node
                ) {
                    visit(child, null);
                } else {
                    visit(child, activeFunctionId);
                }
            }
        }

        visit(sourceFile, null);
    }

    return {
        functions,
        graph
    };
}

function getChangedLines(patch) {
    if (!patch) {
        return [];
    }

    const lines = patch.split("\n");
    const changedLines = [];

    let newLine = 0;
    let hasAddedLines = false;
    const hunkStarts = [];

    for (const line of lines) {
        const match = line.match(
            /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/
        );

        if (match) {
            newLine = Number(match[1]);
            hunkStarts.push(newLine);
            continue;
        }

        if (line.startsWith("+++ ") || line.startsWith("--- ")) {
            continue;
        }

        if (line.startsWith("+")) {
            changedLines.push(newLine);
            newLine++;
            hasAddedLines = true;
        } else if (line.startsWith("-")) {
            // Removed lines do not advance the new-file line number.
        } else if (line.startsWith(" ")) {
            newLine++;
        }
    }

    // For deletion-only changes, use the new-side hunk positions.
    if (!hasAddedLines) {
        return hunkStarts;
    }

    return changedLines;
}

function findChangedFunctions(analysis, changedFiles) {
    // here changed files we get from the pr becasue it tells us which files were changed
    const changedFunctions = new Set();

    for (const changedFile of changedFiles) {
        if (changedFile.status === "removed") {
            continue;
        }

        const filename = changedFile.filename.replace(/\\/g, "/");

        const changedLines = getChangedLines(changedFile.patch);

        const matchingFunctions = Object.entries(analysis.functions)
            .filter(([id, fn]) => {
                return (
                    fn.file === filename &&
                    changedLines.some(line =>
                        line >= fn.startLine && line <= fn.endLine
                    )
                );
            });

        for (const [id] of matchingFunctions) {
            changedFunctions.add(id);
        }

        // If the diff cannot be mapped, fall back to functions
        // in that changed file.
        if (matchingFunctions.length === 0 && changedLines.length === 0) {
            for (const [id, fn] of Object.entries(analysis.functions)) {
                if (fn.file === filename) {
                    changedFunctions.add(id);
                }
            }
        }
    }

    return [...changedFunctions];
}

function findAffectedFunctions(graph, changedFunctions) {
    const reverseGraph = {};

    for (const id of Object.keys(graph)) {
        reverseGraph[id] = [];
    }

    // Reverse the graph: callee -> callers.
    for (const [caller, callees] of Object.entries(graph)) {
        for (const callee of callees) {
            if (!reverseGraph[callee]) {
                reverseGraph[callee] = [];
            }

            reverseGraph[callee].push(caller);
        }
    }

    const visited = new Set();
    const queue = [...changedFunctions];

    while (queue.length > 0) {
        const current = queue.shift();

        if (visited.has(current)) {
            continue;
        }

        visited.add(current);

        for (const caller of reverseGraph[current] || []) {
            if (!visited.has(caller)) {
                queue.push(caller);
            }
        }
    }

    return [...visited];
}

async function runPRAnalysis({
    owner,
    repo,
    headSha,
    token,
    changedFiles
}) {
    const repoPath = await getRepositorySnapshot({
        owner,
        repo,
        sha: headSha,
        token
    });

    let analysis = await loadAnalysis(owner, repo, headSha);

    if (!analysis) {
        analysis = buildRepositoryAnalysis(repoPath);

        await saveAnalysis(owner, repo, headSha, analysis);
    }

    const changedFunctions = findChangedFunctions(
        analysis,
        changedFiles
    );

    const affectedFunctions = findAffectedFunctions(
        analysis.graph,
        changedFunctions
    );

    const functionCode = {};

    for (const id of affectedFunctions) {
        if (analysis.functions[id]) {
            functionCode[id] = analysis.functions[id].code;
        }
    }

    return {
        changed_functions: changedFunctions,
        affected_functions: affectedFunctions,
        function_code: functionCode
    };
}

// Python sends input through stdin and receives JSON through stdout.
if (require.main === module) {
    let input = "";

    process.stdin.setEncoding("utf8");

    process.stdin.on("data", chunk => {
        input += chunk;
    });

    process.stdin.on("end", async () => {
        try {
            const args = JSON.parse(input);

            const result = await runPRAnalysis(args);

            process.stdout.write(JSON.stringify(result));
        } catch (error) {
            console.error(error);
            process.exitCode = 1;
        }
    });
}

module.exports = {
    buildRepositoryAnalysis,
    runPRAnalysis
};
