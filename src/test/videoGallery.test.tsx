import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VideoGallery } from "@/components/birthday/VideoGallery";
import { isDirectVideoFile } from "@/utils/mediaUtils";

const fixture = vi.hoisted(() => ({ videos: [] as string[] }));

vi.mock("@/features/core/store/useBirthdayStore", () => ({
    useBirthdayStore: () => ({ config: { videos: fixture.videos } }),
}));
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => true }));
vi.mock("@/i18n", () => ({
    useTranslation: () => ({ isHindi: false, isBengali: false, isFrench: false }),
}));
vi.mock("framer-motion", () => ({
    motion: { div: ({ children }: PropsWithChildren) => <div>{children}</div> },
}));

beforeEach(() => {
    fixture.videos = [];
});
afterEach(cleanup);

describe("direct video classification", () => {
    it.each([
        "https://media.test/clip.MP4",
        "https://media.test/clip.WEBM?token=abc",
        "/clips/movie.OGG#t=2",
        "https://media.test/clip.ogv",
    ])("recognizes %s", (url) => {
        expect(isDirectVideoFile(url)).toBe(true);
    });

    it.each([
        "https://youtube.com/watch?v=abc",
        "https://media.test/watch?name=clip.mp4",
        "https://media.test/clip.mp4.html",
    ])("does not confuse an embed or query with a direct file: %s", (url) => {
        expect(isDirectVideoFile(url)).toBe(false);
    });
});

describe("VideoGallery", () => {
    it("renders uppercase and signed file URLs as native videos while retaining embeds", () => {
        fixture.videos = [
            "https://media.test/clip.MP4",
            "https://media.test/clip.WEBM?token=abc",
            "https://www.youtube.com/watch?v=abcdefghijk",
        ];
        const { container } = render(<VideoGallery />);
        expect(container.querySelectorAll("video")).toHaveLength(2);
        expect(container.querySelector("iframe")).not.toBeNull();
    });

    it("shows the existing error fallback without hiding a replacement video", () => {
        fixture.videos = ["https://media.test/broken.MP4"];
        const { container, rerender } = render(<VideoGallery />);
        const video = container.querySelector("video");
        expect(video).not.toBeNull();
        fireEvent.error(video!);
        expect(screen.getByText("Unable to play this video right now.")).toBeInTheDocument();

        fixture.videos = ["https://media.test/replacement.WEBM"];
        rerender(<VideoGallery />);
        expect(container.querySelector("video")).toHaveAttribute("src", fixture.videos[0]);
        expect(screen.queryByText("Unable to play this video right now.")).not.toBeInTheDocument();
    });
});
