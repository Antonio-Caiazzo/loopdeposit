import { test, expect } from "@playwright/test";
import { JsonRpcProvider, Contract, encodeBytes32String } from "ethers";
import fs from "node:fs";
const abi = JSON.parse(fs.readFileSync("lib/abi.json", "utf8"));
test("Dal Bar A al Bar B, credito, prelievo e duplicato", async ({
  page,
  request,
}) => {
  const server = await (await request.get("/api/network")).json();
  expect(server.test).toBe(true);
  expect(server.merchants).toHaveLength(3);
  expect(server.items).toHaveLength(10);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const as = async (index: number) => {
    await page.getByLabel("Account demo").selectOption(String(index));
    await expect(page.getByLabel("Account demo")).toHaveValue(String(index));
  };
  const confirmed = async () =>
    await expect(page.getByRole("status")).toContainText("Confermata", {
      timeout: 15000,
    });
  await page.goto("/");
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(255, 255, 255)",
  );
  await page.screenshot({ path: ".local/desktop.png" });
  await page.getByRole("link", { name: "Prova la demo" }).click();
  await expect(page.getByLabel("Account demo")).toHaveValue("1");
  await as(1);
  await button("Usa Cliente 1").click();
  await button("Prepara consegna").click();
  await confirmed();
  await expect(page.getByText("Annulla prenotazione")).toBeVisible();
  await as(4);
  await button("Versa 0.01 ETH di prova").click();
  await confirmed();
  await expect(
    page.getByText("Riporta il contenitore", { exact: false }),
  ).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Cauzione versata");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.screenshot({ path: ".local/loan.png", fullPage: true });
  await as(2);
  await expect(button("Conferma reso")).toBeDisabled();
  await page.getByRole("checkbox").check();
  await button("Conferma reso").click();
  await confirmed();
  await expect(page.getByText("Custode · Bar B")).toBeVisible();
  await as(4);
  await button("Ritira credito").click();
  await confirmed();
  await expect(button("Ritira credito")).toHaveCount(0);
  const rpc = new JsonRpcProvider("http://127.0.0.1:8546");
  const c = new Contract(server.address, abi, await rpc.getSigner(2));
  const k = encodeBytes32String("LD-001");
  expect((await c.containers(k)).custodian).toBe(server.actors[2]);
  expect(await c.refundable()).toBe(0n);
  await expect(c.returnContainer.staticCall(k, 1)).rejects.toThrow(
    /WrongState/,
  );
  rpc.destroy();
});
test("Mobile, ricerca manuale, QR, amministrazione e rete", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(255, 255, 255)",
  );
  await page.screenshot({ path: ".local/mobile.png", fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  await page.goto("/app?id=LD-002");
  await expect(page.getByAltText("QR LD-002")).toBeVisible();
  await page.screenshot({ path: ".local/phone.png", fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  await page.getByLabel("Codice sul contenitore").fill("IGNOTO");
  await page.getByText("Cerca", { exact: true }).click();
  await expect(page.locator("main [role=alert]")).toContainText(
    "non registrato",
  );
  await page.getByLabel("Account demo").selectOption("0");
  await expect(page.getByText("Autorizza", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Rete", exact: true }).click();
  await expect(page.getByText("Cicli completati")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
});
test("Provider EIP-1193 locale e rifiuto della rete errata", async ({
  page,
}) => {
  await page.addInitScript(() => {
    let chain = "0x1";
    let seq = 0;
    Object.defineProperty(window, "ethereum", {
      value: {
        request: async ({
          method,
          params,
        }: {
          method: string;
          params: unknown[];
        }) => {
          if (method === "eth_chainId" && chain === "0x1") {
            chain = "0x7a69";
            return "0x1";
          }
          const body = {
            jsonrpc: "2.0",
            id: ++seq,
            method: method === "eth_requestAccounts" ? "eth_accounts" : method,
            params: params || [],
          };
          const result = await (
            await fetch("http://127.0.0.1:8546", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            })
          ).json();
          if (result.error) throw result.error;
          if (body.method === "eth_accounts") return [result.result[1]];
          return result.result;
        },
      },
    });
  });
  await page.goto("/app?id=LD-004");
  const connect = page.getByText("Connetti MetaMask");
  await connect.click();
  await expect(page.getByRole("status")).toContainText(
    "Seleziona Hardhat locale",
  );
  await connect.click();
  await expect(page.getByText("Torna alla demo")).toBeVisible();
  await page.getByText("Usa Cliente 1").click();
  await page.getByText("Prepara consegna").click();
  await expect(page.getByRole("status")).toContainText("Confermata", {
    timeout: 15000,
  });
  await page.getByText("Annulla prenotazione").click();
  await expect(page.getByText("Prepara consegna")).toBeVisible({
    timeout: 15000,
  });
});
test("Research Lab e dati scaricabili", async ({ page, request }) => {
  await page.goto("/lab");
  await expect(page.getByText("Duplicati bloccati")).toBeVisible();
  await expect(page.locator(".gas")).toHaveCount(4);
  await page.screenshot({ path: ".local/lab.png", fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBe(375);
  const r = await request.get("/api/results?type=csv");
  expect((await r.text()).trim().split("\n")).toHaveLength(121);
  expect(
    (await (await request.get("/api/results")).json()).rq1.checks,
  ).toHaveLength(60);
});
