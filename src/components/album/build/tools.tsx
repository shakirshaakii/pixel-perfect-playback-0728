import type { ComponentType } from "react";
import {
  BookHeart,
  Brush,
  Download,
  Film,
  Frame,
  Heart,
  Image,
  LayoutGrid,
  LayoutTemplate,
  Palette,
  ScanFace,
  Settings,
  Shield,
  SlidersHorizontal,
  Stamp,
  Trash2,
  Type,
  User,
  type LucideIcon,
} from "lucide-react";

import { ColourTool, CoverTool, FramesTool, GridTool, LoveStoryTool, TemplatesTool, TypographyTool, WatermarkTool } from "./design-tools";
import { OrganizeTool } from "./tools-organize";
import { FacesTool, HighlightsTool, VideosTool } from "./tools-people";
import { FavouritesTool, PrivacyTool, SettingsTool } from "./tools-sharing";

export type TabId = "design" | "media" | "people" | "settings";

/** Which part of the album the preview shows while a tool is open. */
export type PreviewFocus = "full" | "cover" | "gallery" | "highlights" | "story";

export type ToolDef = { id: string; tab: TabId; label: string; icon: LucideIcon; Component: ComponentType; focus: PreviewFocus };

export const tabs: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: "design", label: "Design", icon: Brush },
  { id: "media", label: "Media", icon: Image },
  { id: "people", label: "People", icon: User },
  { id: "settings", label: "Settings", icon: Settings },
];

function VideosAndHighlights() {
  return (
    <div className="space-y-8">
      <VideosTool />
      <HighlightsTool />
    </div>
  );
}

/** Add a tool by adding a row. Design tools open in the options column; the rest open over the canvas. */
export const tools: ToolDef[] = [
  { id: "templates", tab: "design", label: "Templates", icon: LayoutTemplate, Component: TemplatesTool, focus: "full" },
  { id: "cover", tab: "design", label: "Cover", icon: Image, Component: CoverTool, focus: "cover" },
  { id: "typography", tab: "design", label: "Typography", icon: Type, Component: TypographyTool, focus: "cover" },
  { id: "colour", tab: "design", label: "Colour", icon: Palette, Component: ColourTool, focus: "full" },
  { id: "grid", tab: "design", label: "Grid", icon: LayoutGrid, Component: GridTool, focus: "gallery" },
  { id: "frames", tab: "design", label: "Frames", icon: Frame, Component: FramesTool, focus: "highlights" },
  { id: "watermark", tab: "design", label: "Watermark", icon: Stamp, Component: WatermarkTool, focus: "gallery" },
  { id: "story", tab: "design", label: "Love story", icon: BookHeart, Component: LoveStoryTool, focus: "story" },
  { id: "organize", tab: "media", label: "Organize", icon: LayoutGrid, Component: OrganizeTool, focus: "gallery" },
  { id: "videos", tab: "media", label: "Videos", icon: Film, Component: VideosAndHighlights, focus: "highlights" },
  { id: "trash", tab: "media", label: "Trash", icon: Trash2, Component: () => <OrganizeTool initialView="trash" />, focus: "gallery" },
  { id: "faces", tab: "people", label: "Faces", icon: ScanFace, Component: FacesTool, focus: "full" },
  { id: "favourites", tab: "people", label: "Favourites", icon: Heart, Component: FavouritesTool, focus: "gallery" },
  { id: "general", tab: "settings", label: "General", icon: SlidersHorizontal, Component: SettingsTool, focus: "full" },
  { id: "privacy", tab: "settings", label: "Privacy", icon: Shield, Component: () => <PrivacyTool part="privacy" />, focus: "full" },
  { id: "download", tab: "settings", label: "Download", icon: Download, Component: () => <PrivacyTool part="downloads" />, focus: "full" },
];

export function toolsFor(tab: TabId): ToolDef[] {
  return tools.filter((tool) => tool.tab === tab);
}

export function findTool(id: string): ToolDef {
  return tools.find((tool) => tool.id === id) ?? tools[0]!;
}
