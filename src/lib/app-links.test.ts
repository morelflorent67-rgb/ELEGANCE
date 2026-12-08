import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { APP_LINKS, storeRedirectScript } from "./app-links";

const redirectFor = (userAgent: string) => {
  let target: string | null = null;
  runInNewContext(storeRedirectScript, {
    navigator: { userAgent },
    location: { replace: (url: string) => (target = url) },
  });
  return target;
};

describe("/app : chaque téléphone vers son magasin", () => {
  it("iPhone vers l'App Store", () => {
    expect(redirectFor("Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)")).toBe(APP_LINKS.appStore);
  });
  it("Android vers Google Play", () => {
    expect(redirectFor("Mozilla/5.0 (Linux; Android 16; Pixel 9)")).toBe(APP_LINKS.googlePlay);
  });
  it("un ordinateur reste sur la page", () => {
    expect(redirectFor("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBeNull();
  });
});
