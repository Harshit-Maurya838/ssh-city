import type { MetadataRoute } from "next";
import { words } from "@/content/words";
import { levels } from "@/sim/levels";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "",
    ...levels.map(({ id }) => `/play/${id}`),
    "/words",
    ...words.map(({ slug }) => `/words/${slug}`),
  ].map((path) => ({ url: `https://ssh.site${path}` }));
}
