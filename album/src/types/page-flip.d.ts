declare module "page-flip" {
  export interface FlipSettings {
    width: number; height: number; size?: "fixed" | "stretch";
    minWidth?: number; maxWidth?: number; minHeight?: number; maxHeight?: number;
    drawShadow?: boolean; flippingTime?: number; usePortrait?: boolean; startZIndex?: number;
    autoSize?: boolean; maxShadowOpacity?: number; showCover?: boolean; mobileScrollSupport?: boolean;
    swipeDistance?: number; clickEventForward?: boolean; useMouseEvents?: boolean;
    startPage?: number; showPageCorners?: boolean; disableFlipByClick?: boolean;
  }
  export interface FlipEvent { data: unknown; object: PageFlip }
  export class PageFlip {
    constructor(element: HTMLElement, settings: FlipSettings);
    loadFromHTML(items: NodeListOf<HTMLElement> | HTMLElement[]): void;
    destroy(): void;
    flip(page: number, corner?: "top" | "bottom"): void;
    flipNext(corner?: "top" | "bottom"): void;
    flipPrev(corner?: "top" | "bottom"): void;
    turnToPage(page: number): void;
    getCurrentPageIndex(): number;
    getPageCount(): number;
    getOrientation(): "portrait" | "landscape";
    update(): void;
    on(event: string, cb: (e: FlipEvent) => void): this;
  }
}
