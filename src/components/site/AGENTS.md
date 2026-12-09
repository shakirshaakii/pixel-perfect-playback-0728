# Photographer Website rules

- Website templates remain in catalogue.ts and dna.ts; config.ts creates independent JSON copies containing theme, navigation, pages, ordered visible sections and content. SiteRenderer in render/SiteRender.tsx is the only composition engine; SiteRender is its compatibility adapter, so thumbnails and full previews cannot drift. Layout uses container queries at fixed preview widths.
- Sample photos are resolved only through sample-content.ts using existing project asset pointers; SamplePhoto handles load errors with accessible icon fallbacks. Previews never imply that a website has been saved or published. The project creation and publication phases must precede making templates usable.
- Navigation is scoped to each renderer instance: multi-page destinations select page sections, One-Page destinations scroll to sections; only thumbnails are inert, so full previews can be used without affecting the workspace URL.
- Catalogue invariants and immutable template-copy rules are tested in src/test/website-rules.test.ts and website-config.test.ts.

- The template page shows only built templates (templatesInCategory), selects nothing on entry, and never nests interactive elements: thumbnails sit beside a button whose ::before covers the card, because rendered sites contain their own buttons and links.
- The editor (WebsiteEditor.tsx) renders only one edit panel at a time (side panel at lg+, bottom sheet below) so field ids stay unique; it shows only groups that really work, and later phases add Photos, Colours, Professional Customisation and Publish there.
