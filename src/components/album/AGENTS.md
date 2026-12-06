# Album flow rules

- The Build step is one editor workspace (src/components/album/build/): all tool state lives in AlbumDraft.build (BuildState in src/lib/build-model.ts) and every change goes through BuildContext.set so Undo/Redo (50 steps) covers all tools; Build is valid only when a cover and template are set.
- Build tools are rows in build/tools.tsx (tab, icon, component, preview focus); Design-tab tools render in the 400px options column via build/design-tools.tsx and ui.tsx (OptionCard, FineTune), other tabs render over the canvas, so new tools need no shell changes. Presets (templates, palettes, cover layouts, frames, watermarks) are data in src/lib/build-presets.ts.
- The Build editor is a fixed full-viewport overlay (one 64px top bar, 320px nav column, options column, preview canvas) styled Pixieset-thin: 1px borders, no tints, gold only for Continue, selected-card ring and active tab, because the user specified it.
- Build fonts load on demand via src/lib/font-loader.ts (one Google Fonts link per family) instead of a giant head link, to keep first load light.
- The Experience step is the Experience Studio (src/components/album/experience/): one ExperienceConfig in AlbumDraft.experience, pure rules in src/lib/experience-model.ts, presets in src/lib/studio-presets.ts, and ExperienceFrame (Player.tsx) is the single time-based engine for the studio preview and the guest player, so what photographers see is what guests get.
- Published experiences are JSON snapshots in AlbumDraft.experienceVersions (v1, v2…); guests read the latest snapshot, so edits never reach guests until Publish/Update.
- Studio music is a Web Audio synthesised pad per catalogue track until licensed audio files exist; uploads and voice notes play as real audio.
