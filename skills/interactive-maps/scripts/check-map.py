"""Headless browser test of a built maps page.

Usage: uv run --with playwright python check-map.py maps.html [--out shots] [--theme dark] [--channel chrome]
Scope: line ends, box overlap, label overlap, minimum zoom, flow playback, search, code reader, console errors
Viewports: desktop and phone
Output: one screenshot per view and viewport, exit code 1 on failure
"""

import argparse
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

MIN_ZOOM = 35
VIEWPORTS = {"desktop": (1600, 960), "phone": (390, 844)}
LAYOUT_PROBLEMS = """() => {
  const { nodes, edges, labels } = S.L, problems = [];
  const boxes = Object.entries(nodes).filter(([, n]) => !n.group);
  const touches = (p, n) => p.x >= n.x - 3 && p.x <= n.x + n.w + 3 && p.y >= n.y - 3 && p.y <= n.y + n.h + 3;
  const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  for (const line of S.view.lines) {
    const points = edges[line.id];
    if (!points) { problems.push(`${line.id}: missing route`); continue; }
    if (!touches(points[0], nodes[line.from])) problems.push(`${line.id}: detached start`);
    if (!touches(points.at(-1), nodes[line.to])) problems.push(`${line.id}: detached end`);
  }
  boxes.forEach(([id, box], i) => {
    for (const [other, next] of boxes.slice(i + 1)) if (overlap(box, next)) problems.push(`box overlap: ${id}, ${other}`);
  });
  for (const el of document.querySelectorAll('.elabel')) {
    const at = labels[el.dataset.line], w = el.offsetWidth, h = el.offsetHeight;
    const area = { x: at.x - w / 2 + 2, y: at.y - h / 2 + 2, w: w - 4, h: h - 4 };
    for (const [id, box] of boxes) if (overlap(area, box)) problems.push(`label overlap: ${el.dataset.line}, ${id}`);
  }
  return problems;
}"""


def check_view(page, view: str, shot: Path) -> list[str]:
    page.evaluate(f"show({json.dumps(view)})")
    page.wait_for_timeout(450)
    problems = page.evaluate(LAYOUT_PROBLEMS)
    zoom = round(page.evaluate("S.z.k") * 100)
    if zoom < MIN_ZOOM:
        problems.append(f"zoom {zoom}%, minimum {MIN_ZOOM}%")
    page.screenshot(path=shot)
    return [f"{view}: {problem}" for problem in problems]


def check_palette(page, name: str) -> list[str]:
    page.keyboard.press("Control+k")
    page.keyboard.type(name)
    page.keyboard.press("Enter")
    page.wait_for_timeout(400)
    panel = page.inner_text("#panel h3") if page.is_visible("#panel") else None
    page.keyboard.press("Escape")
    return [] if panel else [f"search: no result for {name}"]


def check_code(page) -> list[str]:
    """Every embedded reference: visible reader, highlighted lines for a range."""
    return page.evaluate("""() => Object.entries(MAP.code?.refs ?? {}).flatMap(([ref, [source]]) => {
      openCode([ref], 0, false);
      if (MAP.code.previews?.[source.path] != null && !source.from) {
        if (!document.querySelector('#c-body .doc')) return [`Markdown preview: ${ref}`];
        document.querySelector('#c-mode').click();
      }
      const lines = document.querySelectorAll('#c-body .ln').length, marked = document.querySelectorAll('#c-body .hl').length;
      const expected = source.from ? source.to - source.from + 1 : 0;
      const open = !document.querySelector('#code').hidden;
      closeCode(false);
      return open && lines && marked === expected ? [] : [`code reader: ${ref}`];
    })""")


def check_flow(page, view: str, flow: str, steps: int) -> list[str]:
    page.evaluate(f"show({json.dumps(view)}, {{flow: {json.dumps(flow)}}})")
    page.wait_for_timeout(200)
    page.keyboard.press("Space")
    for _ in range(steps):
        page.keyboard.press("ArrowRight")
    count = page.inner_text("#p-count")
    page.keyboard.press("Escape")
    return [] if count == f"{steps} / {steps}" else [f"{view}/{flow}: stop at {count}"]


def main() -> int:
    parser = argparse.ArgumentParser(description="Headless browser test of a built maps page")
    parser.add_argument("page", type=Path)
    parser.add_argument("--out", type=Path, default=Path("shots"), help="screenshot directory")
    parser.add_argument("--theme", choices=["light", "dark"], default="light")
    parser.add_argument("--channel", help="installed browser, such as chrome or msedge")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)

    problems: list[str] = []
    record = problems.append
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel=args.channel)
        for device, (width, height) in VIEWPORTS.items():
            page = browser.new_page(viewport={"width": width, "height": height}, color_scheme=args.theme)
            page.on("pageerror", lambda error: record(f"page error: {error}"))
            page.on("console", lambda message: record(f"console: {message.text}") if message.type == "error" else None)
            page.goto(args.page.resolve().as_uri())
            page.wait_for_selector(".box")
            views = page.evaluate("Object.values(views).map((v) => [v.id, v.flows.map((f) => [f.id, f.steps.length])])")
            found: list[str] = []
            for view, flows in views:
                found += check_view(page, view, args.out / f"{view.replace('/', '-')}-{device}-{args.theme}.png")
                for flow, steps in flows:
                    found += check_flow(page, view, flow, steps)
            found += check_palette(page, page.evaluate("Object.values(MAP.maps[0].records)[0].name"))
            found += check_code(page)
            problems += [f"{device}: {problem}" for problem in found]
        browser.close()

    print("\n".join(problems) or f"OK: {len(views)} views, {sum(len(flows) for _, flows in views)} flows")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
