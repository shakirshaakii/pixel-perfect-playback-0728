import type { ComponentType } from "react";
import { Film, Frame, Heart, Image, LayoutGrid, LayoutTemplate, ScanFace, Settings2, Shield, Stamp, Type, type LucideIcon } from "lucide-react";

import { FacesTool, HighlightsTool, VideosTool } from "./tools-people";
import { CoverTool, TemplatesTool, TypographyTool, WatermarkTool } from "./tools-look";
import { OrganizeTool } from "./tools-organize";
import { PrivacyTool, SettingsTool, StoryTool } from "./tools-sharing";

export type ToolId = "cover" | "typography" | "templates" | "watermark" | "faces" | "videos" | "highlights" | "organize" | "privacy" | "settings" | "story";

export type ToolDef = { id: ToolId; label: string; short: string; icon: LucideIcon; Component: ComponentType };

/** Rail order. Add a tool by adding a row here. */
export const tools: ToolDef[] = [
  { id: "cover", label: "Cover", short: "Cover", icon: Image, Component: CoverTool },
  { id: "typography", label: "Typography", short: "Text", icon: Type, Component: TypographyTool },
  { id: "templates", label: "Templates", short: "Templates", icon: LayoutTemplate, Component: TemplatesTool },
  { id: "watermark", label: "Watermark", short: "Watermark", icon: Stamp, Component: WatermarkTool },
  { id: "faces", label: "Faces", short: "Faces", icon: ScanFace, Component: FacesTool },
  { id: "videos", label: "Videos", short: "Videos", icon: Film, Component: VideosTool },
  { id: "highlights", label: "Highlights + Frames", short: "Frames", icon: Frame, Component: HighlightsTool },
  { id: "organize", label: "Organize", short: "Organize", icon: LayoutGrid, Component: OrganizeTool },
  { id: "privacy", label: "Privacy", short: "Privacy", icon: Shield, Component: PrivacyTool },
  { id: "settings", label: "Settings", short: "Settings", icon: Settings2, Component: SettingsTool },
  { id: "story", label: "Favourites + Love story", short: "Story", icon: Heart, Component: StoryTool },
];

export function findTool(id: ToolId): ToolDef {
  return tools.find((tool) => tool.id === id) ?? tools[0]!;
}
