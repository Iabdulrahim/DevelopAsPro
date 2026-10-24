/**
 * Server modules: both PowerPoint generators really produce a valid .pptx
 * (QIIB deck unchanged in structure: 7 slides; ABP deck: 7 slides, no QIIB branding, with designs).
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { addRelation, coerceSchema } from "@/lib/abp/database";
import { buildAbpPresentation } from "@/lib/presentation/abp-content";
import { generateAbpPresentation } from "@/lib/presentation/abp-pptx";
import { buildPresentationContent } from "@/lib/presentation/content";
import { generatePresentation } from "@/lib/presentation/pptx";

/** File names inside a zip (central directory). */
function zipNames(buf: Buffer): string[] {
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const count = buf.readUInt16LE(eocd + 10);
  let o = buf.readUInt32LE(eocd + 16);
  const names: string[] = [];
  for (let i = 0; i < count; i++) {
    const n = buf.readUInt16LE(o + 28);
    const extra = buf.readUInt16LE(o + 30);
    const comment = buf.readUInt16LE(o + 32);
    names.push(buf.subarray(o + 46, o + 46 + n).toString("utf8"));
    o += 46 + n + extra + comment;
  }
  return names;
}

const slides = (names: string[]) => names.filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).length;

describe("PowerPoint generation", () => {
  test("QIIB deck (English and Arabic) still has 7 slides", async () => {
    for (const locale of ["en", "ar"] as const) {
      const content = buildPresentationContent({ projectName: "SmartSaver", vercelUrl: "https://smart.vercel.app" }, locale);
      const buf = await generatePresentation(content, { style: "Banking", highlight: 0, author: "Test", locale });
      assert.equal(slides(zipNames(buf)), 7, locale);
    }
  });

  test("ABP deck: 7 slides, approved designs embedded, no QIIB branding", async () => {
    const schema = addRelation(
      coerceSchema({ tables: [{ id: "tb-a", name: "lists", fields: [{ id: "f1", name: "id", type: "id", primaryKey: true }] }, { id: "tb-b", name: "tasks", fields: [{ id: "f2", name: "id", type: "id", primaryKey: true }] }] })!,
      "tb-a",
      "tb-b",
    );
    // 1×1 white JPEG
    const jpeg = "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==";
    for (const locale of ["en", "ar"] as const) {
      const content = buildAbpPresentation(
        { idea: { appName: "TaskBuddy", problem: "Forgetting", targetUsers: "Students", solution: "Lists", mainFeatures: ["Add", "Tick"], whyUseful: "Helps" }, pagePlan: { pages: [{ id: "p1", name: "Home", purpose: "Lists", importantContent: [], features: [], userActions: [] }] }, dbSchema: schema },
        locale,
      );
      const buf = await generateAbpPresentation(content, {
        style: "Modern",
        author: "Test",
        locale,
        liveUrl: "https://taskbuddy.vercel.app",
        designs: [{ data: `image/jpeg;base64,${jpeg}`, width: 1, height: 1 }],
      });
      const names = zipNames(buf);
      assert.equal(slides(names), 7, locale);
      assert.ok(names.some((n) => n.startsWith("ppt/media/")), "images are embedded");
      const text = buf.toString("latin1");
      assert.ok(!text.includes("QIIB"), "no QIIB branding in ABP deck");
    }
  });
});
