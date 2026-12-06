# Photographer Website rules

- Photographer Website: DNA parts in src/lib/site/dna.ts, 48-template catalogue + search in src/lib/site/catalogue.ts, one SiteRender (src/components/site/render/) composes hero/nav/gallery/section/footer variants for thumbnails, previews and later the published site; layout uses container queries (@3xl tablet, @5xl desktop) so scaled previews and real pages share one markup.
- Website photos come only from samplePack in src/lib/site/sample-content.ts (/public/sample-wedding/<kind>/); empty slots render labelled "Sample photo" placeholders, never stock. Catalogue rules (counts, unique hero+nav+gallery per category, no recolours) are enforced in src/test/website-rules.test.ts.
