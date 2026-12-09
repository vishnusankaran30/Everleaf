export type PaperStyle = "cream" | "white" | "kraft";
export type FrameStyle = "polaroid" | "plain" | "rounded";
export type CaptionFont = "handwritten" | "classic" | "modern";
export type AlbumLayout = "flipbook" | "grid" | "masonry" | "story";
export type DownloadFormat = "photo" | "zip" | "pdf";
export type WatermarkPosition =
  | "north_west" | "north" | "north_east"
  | "west" | "center" | "east"
  | "south_west" | "south" | "south_east";

export interface Theme {
  coverPreset: string; // id from COVER_PRESETS or "custom"
  coverColor: string;
  coverGradient: boolean; // brand plum vertical gradient
  accent: string;
  paper: PaperStyle;
  frame: FrameStyle;
  captionFont: CaptionFont;
  showNotes: boolean;
  showPageNumbers: boolean;
  /** How visitors see the album first: the 3D flipbook or a gallery layout. */
  layout: AlbumLayout;
  /** Photo size inside the book, % of the maximum (60–100). */
  photoScale: number;
  /** Breathing room around photos, 0–100 (50 = default). */
  spacing: number;
  /** Gallery columns on desktop (2–5). */
  columns: number;
  /** Gallery tile corner radius in px (0–28). */
  radius: number;
  /** Custom viewer background colour (null = default dark stage). */
  bgColor: string | null;
  /** Photo shown on the front cover (null = typographic cover). */
  coverPhotoId: number | null;
}

export interface DownloadSettings {
  enabled: boolean;
  formats: DownloadFormat[];
  passwordHash: string | null;
  watermark: { enabled: boolean; text: string; position: WatermarkPosition };
}

/** Photo as sent to the browser (URLs already resolved, no secrets). */
export interface PublicPhoto {
  id: number;
  src: string; // web preset
  thumb: string; // thumbnail preset
  medium: string; // 900px preset used by gallery layouts
  caption: string;
  note: string;
  rotation: number; // degrees, resolved (override or stable-random)
  frame: FrameStyle;
  width: number;
  height: number;
}

export interface PublicAlbum {
  id: number;
  slug: string;
  title: string;
  description: string;
  coverTitle: string;
  coverSubtitle: string;
  dedicationText: string;
  closingText: string;
  theme: Theme;
  photos: PublicPhoto[];
  musicUrl: string | null;
  downloads: {
    enabled: boolean;
    formats: DownloadFormat[];
    hasPassword: boolean;
  };
}
