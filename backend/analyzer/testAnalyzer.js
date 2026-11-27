
const ts = require("typescript");
const fs = require("fs");
const path = require("path");

const filePath = path.join(__dirname, "../test-repo/checkoutController.js");

const sourceCode = fs.readFileSync(filePath, "utf8");

const sourceFile = ts.createSourceFile(
    filePath,
    sourceCode,
    ts.ScriptTarget.Latest,
    true
);

function analyze(node) {

    if (ts.isFunctionDeclaration(node)) {
        console.log("Function:", node.name?.text);
    }

    ts.forEachChild(node, analyze);
}

analyze(sourceFile);
