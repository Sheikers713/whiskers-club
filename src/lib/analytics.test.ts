import { describe, expect, it } from "vitest";
import { belgradeDay, deviceOf, isBot, referrerHost, splitPath } from "./analytics-utils";

const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
const tab = "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

describe("site statistics helpers", () => {
  it("splits the language off the path", () => {
    expect(splitPath("/ru/cats/garfild?x=1#donate")).toEqual({ locale: "ru", path: "/cats/garfild" });
    expect(splitPath("/en")).toEqual({ locale: "en", path: "/" });
    expect(splitPath("/sr/help/")).toEqual({ locale: "sr", path: "/help" });
    expect(splitPath("/russia")).toEqual({ locale: null, path: "/russia" });
  });

  it("keeps only external referrer hosts", () => {
    expect(referrerHost("https://www.google.com/search?q=cats", ["whiskers-club.com"])).toBe("google.com");
    expect(referrerHost("https://l.facebook.com/l.php?u=x", [])).toBe("facebook.com");
    expect(referrerHost("https://whiskers-club.com/ru/cats", ["whiskers-club.com"])).toBeNull();
    expect(referrerHost("http://localhost:3000/ru", ["localhost:3000"])).toBeNull();
    expect(referrerHost("not a url", [])).toBeNull();
    expect(referrerHost("", [])).toBeNull();
  });

  it("tells devices and bots apart", () => {
    expect(deviceOf(iphone)).toBe("mobile");
    expect(deviceOf(mac)).toBe("desktop");
    expect(deviceOf(tab)).toBe("tablet");
    expect(isBot(iphone)).toBe(false);
    expect(isBot("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)")).toBe(true);
    expect(isBot("TelegramBot (like TwitterBot)")).toBe(true);
    expect(isBot(null)).toBe(true);
    expect(isBot("Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36 Telegram-Android/11.5.3")).toBe(false);
  });

  it("uses the Belgrade date", () => {
    expect(belgradeDay(new Date("2026-12-22T23:30:00Z"))).toBe("2026-12-23");
  });
});
