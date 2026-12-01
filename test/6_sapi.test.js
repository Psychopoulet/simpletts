// deps

    // natives
    const { strictEqual } = require("node:assert");
    const { EventEmitter } = require("node:events");
    const childProcess = require("node:child_process");
    const os = require("node:os");
    const { join } = require("node:path");

    // externals
    const { describe, it, mock } = require("bun:test");

// consts

    const VOICES = "Gender|Age|Name|Language|Vendor|Version\nFemale|Adult|Zira|409|Microsoft|11.0\n";

// private

    const _execQueue = [];
    let _spawnOptions = {
        "code": 0,
        "stderr": "",
        "hang": false,
        "killThrows": false
    };
    let _child = null;

    function _exec (_command, callback) {

        const result = _execQueue.shift() || {
            "err": null,
            "stdout": VOICES,
            "stderr": ""
        };

        process.nextTick(() => {
            callback(result.err, result.stdout, result.stderr);
        });

    }

    function _spawn () {

        const child = new EventEmitter();

        child.stderr = new EventEmitter();
        child.kill = () => {

            if (_spawnOptions.killThrows) {
                _spawnOptions.killThrows = false;
                throw new Error("kill failed");
            }

            child.emit("close", 0);

            return true;

        };
        _child = child;

        if (!_spawnOptions.hang) {

            process.nextTick(() => {

                if ("" !== _spawnOptions.stderr) {
                    child.stderr.emit("data", Buffer.from(_spawnOptions.stderr));
                }

                child.emit("close", _spawnOptions.code);

            });

        }

        return child;

    }

    function _waitForReader (tts) {

        const started = Date.now();

        function poll () {

            if (tts._reader) {
                return Promise.resolve();
            }

            if (1000 < Date.now() - started) {
                return Promise.reject(new Error("reader was not started"));
            }

            return new Promise((resolve) => {
                setTimeout(resolve, 10);
            }).then(poll);

        }

        return poll();

    }

// module

    mock.module("node:os", () => {

        return {
            ...os,
            "platform": () => {
                return "win32";
            }
        };

    });

    mock.module("node:child_process", () => {

        return {
            ...childProcess,
            "exec": _exec,
            "spawn": _spawn
        };

    });

    const SimpleTTS = require(join(__dirname, "..", "lib", "src", "main.cts"));

// tests

describe("sapi voices", () => {

    it("should list voices through cscript", () => {

        const tts = new SimpleTTS();

        strictEqual(tts.getTTSSystem(), "sapi");

        return tts.getVoices().then((voices) => {

            strictEqual(voices.length, 1);
            strictEqual(voices[0].name, "zira");
            strictEqual(voices[0].gender, "female");

        });

    });

    it("should reject with stderr when listing voices fails", () => {

        _execQueue.push({
            "err": new Error("Command failed"),
            "stdout": "",
            "stderr": "list failed"
        });

        const tts = new SimpleTTS();

        return tts.getVoices().then(() => {
            return Promise.reject(new Error("There is no generated Error"));
        }, (err) => {

            strictEqual(err instanceof Error, true);
            strictEqual(err.message.includes("list failed"), true);

        });

    });

    it("should reject with the process error when stderr is empty", () => {

        const failure = new Error("Command failed");

        _execQueue.push({
            "err": failure,
            "stdout": "",
            "stderr": ""
        });

        const tts = new SimpleTTS();

        return tts.getVoices().then(() => {
            return Promise.reject(new Error("There is no generated Error"));
        }, (err) => {

            strictEqual(err, failure);

        });

    });

});

describe("sapi read", () => {

    it("should play a text through cscript", () => {

        _spawnOptions = {
            "code": 0,
            "stderr": "",
            "hang": false,
            "killThrows": false
        };

        const tts = new SimpleTTS();

        tts.defaultVoice = {
            "gender": "female",
            "name": "zira"
        };

        return tts.read({
            "text": "test",
            "volume": 40,
            "speed": 50,
            "voice": "zira"
        }).then((options) => {

            strictEqual(options.text, "test");
            strictEqual(options.volume, 40);
            strictEqual(options.speed, 50);
            strictEqual(options.voice, "zira");
            strictEqual(tts.isReading(), false);

        });

    });

    it("should reject when playback exits with an error", () => {

        _spawnOptions = {
            "code": 1,
            "stderr": "play failed",
            "hang": false,
            "killThrows": false
        };

        const tts = new SimpleTTS();

        tts.defaultVoice = {
            "gender": "female",
            "name": "zira"
        };

        return tts.read("test").then(() => {
            return Promise.reject(new Error("There is no generated Error"));
        }, (err) => {

            strictEqual(err instanceof Error, true);
            strictEqual(err.message.includes("play failed"), true);
            strictEqual(tts.isReading(), false);

        });

    });

    it("should reject when stopping the reader throws", () => {

        _spawnOptions = {
            "code": 0,
            "stderr": "",
            "hang": true,
            "killThrows": true
        };

        const tts = new SimpleTTS();

        tts.defaultVoice = {
            "gender": "female",
            "name": "zira"
        };

        const reading = tts.read("test");

        reading.catch(() => {
            return null;
        });

        return _waitForReader(tts).then(() => {

            return tts.stopReading().then(() => {
                return Promise.reject(new Error("There is no generated Error"));
            }, (err) => {

                strictEqual(err instanceof Error, true);
                strictEqual(err.message, "kill failed");

                _child.emit("close", 0);

                return reading.catch(() => {
                    return null;
                });

            });

        });

    });

});
