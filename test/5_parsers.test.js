// deps

    // natives
    const { strictEqual, deepStrictEqual } = require("node:assert");
    const { join } = require("node:path");

    // locals
    const parseVoicesEspeak = require(join(__dirname, "..", "lib", "src", "parseVoicesEspeak.ts")).default;
    const parseVoicesSAPI = require(join(__dirname, "..", "lib", "src", "parseVoicesSAPI.ts")).default;
    const readOptionsToEspeakArgs = require(join(__dirname, "..", "lib", "src", "readOptionsToEspeakArgs.ts")).default;
    const readOptionsToSAPIArgs = require(join(__dirname, "..", "lib", "src", "readOptionsToSAPIArgs.ts")).default;

// private

    function _pad (value, length) {
        return (value + " ".repeat(length)).slice(0, length);
    }

    function _voiceLine (gender, name, other) {
        return _pad("5", 4) + _pad("en", 15) + _pad(gender, 3) + _pad(name, 21) + _pad("en/en-us", 14) + other;
    }

// tests

describe("parseVoicesEspeak", () => {

    it("should parse espeak voice columns", () => {

        const voices = parseVoicesEspeak([
            "Pty Language Age/Gender VoiceName File Other Languages",
            _voiceLine("F", "female", "(en)"),
            _voiceLine("M", "male", "")
        ]);

        strictEqual(voices.length, 2);
        deepStrictEqual(voices[0], {
            "Pty": "5",
            "Language": "en",
            "Age/Gender": "F",
            "VoiceName": "female",
            "File": "en/en-us",
            "Other Languages": [ "en" ]
        });
        deepStrictEqual(voices[1], {
            "Pty": "5",
            "Language": "en",
            "Age/Gender": "M",
            "VoiceName": "male",
            "File": "en/en-us",
            "Other Languages": []
        });

    });

});

describe("parseVoicesSAPI", () => {

    it("should parse sapi voice columns", () => {

        const voices = parseVoicesSAPI([
            "Gender|Age|Name|Language|Vendor|Version",
            "Female|Adult|Zira|409|Microsoft|11.0"
        ]);

        strictEqual(voices.length, 1);
        deepStrictEqual(voices[0], {
            "Gender": "Female",
            "Age": "Adult",
            "Name": "Zira",
            "Language": "409",
            "Vendor": "Microsoft",
            "Version": "11.0"
        });

    });

});

describe("readOptionsToSAPIArgs", () => {

    it("should format a voice name", () => {

        const args = readOptionsToSAPIArgs({
            "text": "test",
            "volume": 40,
            "speed": 50,
            "voice": "zira"
        });

        deepStrictEqual(args, [
            "-v",
            "40",
            "-r",
            "0",
            "-voice",
            "zira"
        ]);

    });

    it("should format a voice object", () => {

        const args = readOptionsToSAPIArgs({
            "text": "test",
            "volume": 100,
            "speed": 0,
            "voice": {
                "gender": "female",
                "name": "zira"
            }
        });

        deepStrictEqual(args, [
            "-v",
            "100",
            "-r",
            "-10",
            "-voice",
            "zira"
        ]);

    });

});

describe("readOptionsToEspeakArgs", () => {

    it("should format a voice name", () => {

        const args = readOptionsToEspeakArgs({
            "text": "test",
            "volume": 50,
            "speed": 50,
            "voice": "female"
        });

        deepStrictEqual(args, [
            "-a",
            "100",
            "-s",
            "160",
            "-v",
            "female"
        ]);

    });

    it("should format a voice object", () => {

        const args = readOptionsToEspeakArgs({
            "text": "test",
            "volume": 100,
            "speed": 0,
            "voice": {
                "gender": "male",
                "name": "male"
            }
        });

        deepStrictEqual(args, [
            "-a",
            "200",
            "-s",
            "80",
            "-v",
            "male"
        ]);

    });

});
