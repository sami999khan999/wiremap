import { GRAPH_VERSION, type GraphDocument } from "@loadbearing/contracts";
import { ToastProvider } from "@loadbearing/ui";
import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ExplorerModel } from "../../src/graph/explorer-model.js";
import { ExplorerUrl } from "../../src/graph/explorer-url.js";
import { NodeDetail } from "../../src/graph/node-detail.js";
import { OverviewPanel } from "../../src/graph/overview-panel.js";
import { capabilitiesWith, renderWithFakes } from "../support/render-with-fakes.js";

const file = (path: string) => ({
  path,
  repository: "a/shop",
  language: "typescript" as const,
  role: "service" as const,
  loc: 7,
  exports: [],
});

const document: GraphDocument = {
  version: GRAPH_VERSION,
  meta: {
    analyzer: "t",
    generatedAt: "2026-10-03T00:00:00.000Z",
    repositories: [{ name: "a/shop", commit: null, branch: null }],
    timings: { totalMs: 1 },
  },
  languages: [],
  frameworks: [],
  files: ["cart/src/index.ts", "cart/src/total.ts", "web/page.ts"].map(file),
  edges: [
    { from: "cart/src/index.ts", to: "cart/src/total.ts", kind: "import", certain: true },
    { from: "web/page.ts", to: "cart/src/index.ts", kind: "import", certain: true },
  ],
  unresolved: [],
  coverage: { resolved: 0, total: 0 },
  routes: Array.from({ length: 14 }, (_, n) => ({
    id: `GET /${n < 7 ? "shop" : "admin"}/${n}`,
    method: "GET" as const,
    path: `/${n < 7 ? "shop" : "admin"}/${n}`,
    file: "web/page.ts",
    line: n + 1,
    framework: "nextjs" as const,
    guards: [],
    source: "static" as const,
  })),
  calls: [],
  insights: {
    mostDepended: [{ path: "cart/src/index.ts", dependents: 1 }],
    cycles: [],
    unusedFiles: [],
    unusedExports: [],
    unguardedRoutes: [],
  },
};

const render = (node: React.ReactElement) =>
  renderWithFakes(
    <ToastProvider label="Notices" closeLabel="Close">
      {node}
    </ToastProvider>,
    capabilitiesWith([]),
    undefined,
    ["graph", "common"],
  );

const detail = (path: string, onImpact = vi.fn()) =>
  render(
    <NodeDetail
      document={document}
      view={ExplorerModel.build(document, ExplorerUrl.toState({}))}
      path={path}
      impact={false}
      onImpact={onImpact}
      onSelect={vi.fn()}
      onToggle={vi.fn()}
      onClose={vi.fn()}
    />,
  );

describe("OverviewPanel", () => {
  it("names a shared file by its package, and folds routes by path", async () => {
    const onSelect = vi.fn();
    await render(<OverviewPanel document={document} onSelect={onSelect} />);

    expect(screen.getByRole("heading", { name: "a/shop" })).toBeTruthy();
    expect(screen.getByText("cart/src/index.ts")).toBeTruthy();
    const shop = screen.getByRole("button", { name: /^\/shop/ });
    expect(shop.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(shop);
    expect(shop.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "GET /shop/3" }));
    expect(onSelect).toHaveBeenCalledWith("web/page.ts");
  });
});

describe("NodeDetail", () => {
  it("says how far a change reaches, and offers to show it", async () => {
    const onImpact = vi.fn();
    await detail("cart/src/total.ts", onImpact);

    expect(screen.getByText("2 files depend on this, directly or not")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Show them on the map" }));
    expect(onImpact).toHaveBeenCalledWith(true);
  });

  it("says so when nothing depends on a file, with nothing to show", async () => {
    await detail("web/page.ts");

    expect(screen.getByText("Nothing depends on this")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Show them on the map" })).toBeNull();
  });
});
