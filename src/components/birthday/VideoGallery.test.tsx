import type { ComponentProps } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { VideoGallery } from "./VideoGallery";

const state = vi.hoisted(() => ({ videos: [] as string[], isFrench: false }));

vi.mock("@/features/core/store/useBirthdayStore", () => ({
    useBirthdayStore: () => ({ config: { videos: state.videos } }),
}));

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => true }));
vi.mock("@/i18n", () => ({
    useTranslation: () => ({ isFrench: state.isFrench, isHindi: false, isBengali: false }),
}));
vi.mock("framer-motion", () => ({
    motion: {
        div: ({ children, className, style }: ComponentProps<"div">) =>
            <div className={className} style={style}>{children}</div>,
    },
}));

describe("VideoGallery", () => {
    beforeEach(() => {
        state.videos = [];
        state.isFrench = false;
    });

    it("renders uppercase and signed video files natively while preserving YouTube embeds", () => {
        state.videos = [
            "https://cdn.invalid/clip.MP4",
            "https://cdn.invalid/clip.WEBM?token=stream",
            "https://cdn.invalid/clip.ogg#t=2",
            "https://youtu.be/abcd1234",
        ];
        const { container } = render(<VideoGallery />);

        expect(Array.from(container.querySelectorAll("video"), (video) => video.getAttribute("src")))
            .toEqual(state.videos.slice(0, 3));
        expect(screen.getByTitle("Video memory 4")).toHaveAttribute("src", "https://www.youtube.com/embed/abcd1234");
    });

    it("shows a localized error only for the failed URL and loads a replacement at the same position", () => {
        state.videos = ["https://cdn.invalid/broken.mp4", "https://cdn.invalid/working.mp4"];
        state.isFrench = true;
        const { container, rerender } = render(<VideoGallery />);

        fireEvent.error(container.querySelectorAll("video")[0]);
        expect(screen.getByRole("status")).toHaveTextContent("Impossible de lire cette vidéo pour le moment.");
        expect(container.querySelector("video")).toHaveAttribute("src", state.videos[1]);

        state.videos = ["https://cdn.invalid/replacement.mp4", state.videos[1]];
        rerender(<VideoGallery />);
        expect(screen.queryByRole("status")).not.toBeInTheDocument();
        expect(Array.from(container.querySelectorAll("video"), (video) => video.getAttribute("src")))
            .toEqual(state.videos);
    });

    it("uses optional poster and real captions without inventing a track for other videos", () => {
        const url = "https://cdn.invalid/clip.mp4";
        state.videos = [url, "https://cdn.invalid/other.webm"];
        const { container } = render(
            <VideoGallery videoMetadata={{
                [url]: {
                    poster: "/memories/poster.jpg",
                    captions: [{ src: "/memories/clip-en.vtt", srcLang: "en", label: "English" }],
                },
            }} />,
        );

        const [video, other] = container.querySelectorAll("video");
        expect(video).toHaveAttribute("poster", "/memories/poster.jpg");
        const track = video.querySelector("track");
        expect(track).toHaveAttribute("kind", "captions");
        expect(track).toHaveAttribute("src", "/memories/clip-en.vtt");
        expect(track).toHaveAttribute("srclang", "en");
        expect(track).toHaveAttribute("label", "English");
        expect(other.querySelector("track")).toBeNull();
    });
});
