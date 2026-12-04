
const ts = require("typescript");
const fs = require("fs");
const path = require("path");

const repoDir = path.join(__dirname, "../test-repo");

const files = fs.readdirSync(repoDir)
    .filter(file => file.endsWith(".js"))
    .map(file => path.join(repoDir, file));

const program = ts.createProgram(files, {
    allowJs: true,
    checkJs: true,
    noEmit: true,
    target: ts.ScriptTarget.Latest,
    module: ts.ModuleKind.CommonJS,
    moduleResolution: ts.ModuleResolutionKind.Node10
});

const checker = program.getTypeChecker();

const sourceFiles = program.getSourceFiles().filter(file =>
    path.resolve(file.fileName).startsWith(path.resolve(repoDir) + path.sep)
);


const functions = new Map();

function getFunctionId(node) {
    const relativePath = path.relative(repoDir, node.getSourceFile().fileName);
    return `${relativePath}::${node.name.text}`;
}

function collectFunctions(node) {

    if (ts.isFunctionDeclaration(node) && node.name) {
        const id = getFunctionId(node);
        functions.set(node, id);
    }

    ts.forEachChild(node, collectFunctions);
}

for (const sourceFile of sourceFiles) {
    collectFunctions(sourceFile);
}


// Pass 2: Build function relationships

const graph = {};

for (const [node, id] of functions) {
    graph[id] = [];
}

function analyze(node, currentFunction = null) {

    let functionId = currentFunction;

    if (ts.isFunctionDeclaration(node) && node.name) {
        functionId = functions.get(node);
    }

    if (ts.isCallExpression(node) && functionId) {

        let symbol = checker.getSymbolAtLocation(node.expression);

        if (symbol && (symbol.flags & ts.SymbolFlags.Alias)) {
            symbol = checker.getAliasedSymbol(symbol);
        }

        if (symbol && symbol.declarations) {

            for (const declaration of symbol.declarations) {

                if (functions.has(declaration)) {
                    graph[functionId].push(functions.get(declaration));
                }
            }
        }
    }

    ts.forEachChild(node, child => analyze(child, functionId));
}

for (const sourceFile of sourceFiles) {
    analyze(sourceFile);
}

const reverseGraph = {};

for (const caller in graph) {

    for (const callee of graph[caller]) {

        if (!reverseGraph[callee]) {
            reverseGraph[callee] = [];
        }

        reverseGraph[callee].push(caller);
    }
}



function getAffectedFunctions(changedFunction, reverseGraph) {

    const visited = new Set();
    const queue = [changedFunction];

    visited.add(changedFunction);

    while (queue.length > 0) {

        const current = queue.shift();

        const callers = reverseGraph[current] || [];

        for (const caller of callers) {

            if (!visited.has(caller)) {

                visited.add(caller);
                queue.push(caller);
            }
        }
    }

    return [...visited];
}


const changedFunction = "orderService.js::updateOrder";

const affectedFunctions = getAffectedFunctions(
    changedFunction,
    reverseGraph
);

console.log("\nAffected Functions:");
console.log(affectedFunctions);


// console.log("\nFunction Dependency Graph:\n");
// console.log(graph);
