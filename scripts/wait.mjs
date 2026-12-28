for (let i = 0; i < 80; i++) {
  try {
    const r = await fetch("http://127.0.0.1:8546", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: 1,
        jsonrpc: "2.0",
        method: "eth_chainId",
        params: [],
      }),
    });
    if ((await r.json()).result === "0x7a69") break;
  } catch {}
  await new Promise((resolve) => setTimeout(resolve, 300));
}
