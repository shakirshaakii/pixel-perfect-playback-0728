const loaded = new Set<string>();

/** Loads a Google Font family on demand by adding one stylesheet link. Browser only. */
export function loadGoogleFont(family: string): void {
  if (typeof document === "undefined" || !family || loaded.has(family)) return;
  loaded.add(family);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, "+")}&display=swap`;
  document.head.appendChild(link);
}

/** Registers an uploaded .ttf/.otf/.woff2 file as a usable font family. */
export async function loadCustomFont(file: File): Promise<string> {
  const family = `My ${file.name.replace(/\.(ttf|otf|woff2?)$/i, "").replace(/[^a-z0-9 ]/gi, " ").trim() || "font"}`;
  const face = new FontFace(family, await file.arrayBuffer());
  await face.load();
  document.fonts.add(face);
  loaded.add(family);
  return family;
}
