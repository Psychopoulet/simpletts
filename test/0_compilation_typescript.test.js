// deps

    // natives
    const { exec } = require("node:child_process");
    const { join } = require("node:path");
    const { unlink } = require("node:fs/promises");

// tests

describe("compilation typescript", () => {

    afterAll(() => {
        return unlink(join(__dirname, "typescript", "compilation.js"));
    });

    it("should compile typescript file", (done) => {

        exec("bunx tsc " + join(__dirname, "typescript", "compilation.ts") + " --ignoreConfig --types node", {
            "cwd": join(__dirname, ".."),
            "windowsHide": true
        }, (err) => {
            return err ? done(err) : done();
        });

    });

});
