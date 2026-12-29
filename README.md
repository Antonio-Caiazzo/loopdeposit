# LoopDeposit

Prendi un bicchiere al Bar A e restituiscilo al Bar B. LoopDeposit gestisce la cauzione tramite uno smart contract su Ethereum. Quando il bar conferma il reso, il wallet che ha pagato può ritirare il rimborso.

![Pagina iniziale di LoopDeposit](.github/anteprima.webp)

## Avvio in locale

Servono **Node.js 24** (dalla versione 24.4) e npm. Apri due terminali nella cartella del progetto.

Nel primo installa le dipendenze e lascia attiva la rete locale Hardhat.

```bash
npm ci
npm run chain
```

Nel secondo prepara il contratto, carica i dati di prova e avvia l’app.

```bash
npm run deploy:local
npm run seed:demo
npm run dev
```

Apri [LoopDeposit](http://127.0.0.1:3014). Se riavvii Hardhat, ripeti il deploy e il caricamento dei dati.

## Prova un reso

Apri [il banco del Bar A](http://127.0.0.1:3014/app?role=merchant&id=LD-001) e cambia ruolo da **Account demo** dopo ogni conferma. Puoi usare gli account di prova senza installare MetaMask.

1. **Bar A** — Per il bicchiere `LD-001`, seleziona **Usa Cliente 1** e poi **Prepara consegna**.
2. **Cliente 1** — Versa la cauzione di 0,01 ETH di prova.
3. **Bar B** — Verifica il bicchiere e seleziona **Conferma reso**.
4. **Cliente 1** — Seleziona **Ritira credito** e controlla la ricevuta.

Per provare MetaMask usa un wallet di test con fondi locali sulla rete Hardhat (`http://127.0.0.1:8545`, ID `31337`). Usa solo ETH di prova.

## Test e risultati

Con l’app ferma, esegui `npm run check` per verificare contratto e build. Per i test nel browser esegui `npx playwright install chromium` e poi `npm run test:e2e`.

Puoi consultare i [dati degli esperimenti](experiments/results) o aprire il [Research Lab](http://127.0.0.1:3014/lab) con l’app attiva.
