import { describe, expect, it } from "vitest";
import { isDirectVideoFile, isValidVideoUrl } from "@/utils/mediaUtils";

describe("direct video URLs", () => {
    const cases: [string | null | undefined, boolean][] = [
        ["https://cdn.invalid/clip.MP4", true],
        ["https://cdn.invalid/clip.WEBM?token=abc", true],
        ["https://cdn.invalid/clip.MP4#t=3", true],
        ["https://cdn.invalid/clip.ogg?token=abc#t=1", true],
        ["./memories/clip.mp4", true],
        ["/memories/clip.webm#t=4", true],
        ["  https://cdn.invalid/clip.mp4  ", true],
        ["https://cdn.invalid/watch?file=sample.mp4", false],
        ["https://cdn.invalid/watch#sample.webm", false],
        ["https://cdn.invalid/clip.mp4/preview", false],
        ["https://media.mp4", false],
        ["javascript:clip.mp4", false],
        ["https://[bad]/clip.mp4", false],
        ["", false],
        [null, false],
        [undefined, false],
    ];

    it.each(cases)("classifies %s as %s", (url, expected) => {
        expect(isDirectVideoFile(url)).toBe(expected);
    });

    it("accepts relative Ogg and WebM assets with URL fragments", () => {
        expect(isValidVideoUrl("/memories/clip.OGG#t=2")).toBe(true);
        expect(isValidVideoUrl("./memories/clip.WEBM?token=abc")).toBe(true);
    });
});
