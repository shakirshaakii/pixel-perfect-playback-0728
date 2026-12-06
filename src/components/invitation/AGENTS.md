# Invitation Studio rules

- Invitation Studio: UI in src/components/invitation/, rules in src/lib/invitation/ (model.ts rules, catalogue.ts 90 templates + search, parts.ts design parts, wording.ts suggestWording()), so real AI and more templates slot in without editor changes.
- Invitations store only template, design, wording overrides, hidden/order and photo picks; wedding facts live once on the Project (details.invite, event extras) so all formats share them.
- One renderer per format (render/*) serves thumbnails, editor and guest page; a template is selectable only with a recipe, each with its own layout family (no recolours).
- The invitation editor keeps one 50-step history over {invitation, shared details} and saves through the workspace store.
