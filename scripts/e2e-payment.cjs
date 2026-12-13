/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("node:fs");
const path = require("node:path");

const BASE_URL = process.env.E2E_BASE_URL ?? "http://127.0.0.1:3000";
const CDP_URL = process.env.E2E_CDP_URL ?? "http://127.0.0.1:9222";
const ARTIFACTS = path.join(process.cwd(), "e2e-artifacts");
const EMAIL = process.env.E2E_EMAIL ?? "admin@sigsir.local";
const PASSWORD = process.env.E2E_PASSWORD ?? "SigsirDemo!2026";
const VIOLATION_REFERENCE =
  process.env.E2E_VIOLATION_REFERENCE ?? "INF-2026-0014";
const PAYMENT_AMOUNT = process.env.E2E_PAYMENT_AMOUNT ?? "35.00";
const EXPECTED_FINE = process.env.E2E_EXPECTED_FINE ?? "135,00";
const EXPECTED_STATUS = process.env.E2E_EXPECTED_STATUS ?? "En attente";
const NOTES =
  process.env.E2E_NOTES ?? "E2E navigateur — encaissement simulé partiel";

fs.mkdirSync(ARTIFACTS, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function createTarget(url) {
  const response = await fetch(
    `${CDP_URL}/json/new?${encodeURIComponent(url)}`,
    { method: "PUT" },
  );
  if (!response.ok) {
    throw new Error(`Impossible de créer l'onglet Chrome (${response.status})`);
  }
  return response.json();
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.pageErrors = [];
    ws.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const entry = this.pending.get(message.id);
        if (!entry) return;
        this.pending.delete(message.id);
        if (message.error) entry.reject(new Error(message.error.message));
        else entry.resolve(message.result);
        return;
      }
      if (message.method === "Runtime.exceptionThrown") {
        this.pageErrors.push(
          message.params.exceptionDetails?.exception?.description ??
            message.params.exceptionDetails?.text ??
            "Exception navigateur",
        );
      }
      if (message.method === "Log.entryAdded") {
        const entry = message.params.entry;
        if (entry.level === "error") this.pageErrors.push(entry.text);
      }
      for (const listener of this.listeners.get(message.method) ?? []) {
        listener(message.params);
      }
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  on(method, listener) {
    const listeners = this.listeners.get(method) ?? [];
    listeners.push(listener);
    this.listeners.set(method, listeners);
  }

  async evaluate(expression) {
    const result = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (result.exceptionDetails) {
      throw new Error(
        result.exceptionDetails.exception?.description ??
          result.exceptionDetails.text,
      );
    }
    return result.result?.value;
  }

  async waitFor(expression, label, timeoutMs = 45_000) {
    const startedAt = Date.now();
    while (Date.now() - startedAt < timeoutMs) {
      try {
        if (await this.evaluate(`Boolean(${expression})`)) return;
      } catch {
        // Page en cours de navigation : on réessaie.
      }
      await sleep(250);
    }
    const body = await this.evaluate(
      "document.body ? document.body.innerText.slice(0, 1200) : ''",
    ).catch(() => "");
    const errors = this.pageErrors.slice(-5).join("\n---\n");
    throw new Error(
      `Délai dépassé : ${label}\n--- page ---\n${body}\n--- navigateur ---\n${errors || "(aucune erreur)"}`,
    );
  }

  async navigate(url, waitExpression) {
    await this.send("Page.navigate", { url });
    await this.waitFor(
      `document.readyState === 'complete' && (${waitExpression})`,
      `navigation vers ${url}`,
    );
  }

  async screenshot(name) {
    const { data } = await this.send("Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: false,
    });
    const file = path.join(ARTIFACTS, name);
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    return file;
  }

  async printPdf(name) {
    const { data } = await this.send("Page.printToPDF", {
      printBackground: true,
      format: "A4",
      marginTop: 0.4,
      marginBottom: 0.4,
      marginLeft: 0.4,
      marginRight: 0.4,
    });
    const file = path.join(ARTIFACTS, name);
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    return file;
  }
}

async function main() {
  const target = await createTarget("about:blank");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });

  const cdp = new Cdp(ws);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Log.enable");

  const steps = [];
  const mark = (name, detail = "") => {
    steps.push({ name, detail, at: new Date().toISOString() });
    console.log(`✓ ${name}${detail ? ` — ${detail}` : ""}`);
  };

  await cdp.send("Page.navigate", { url: `${BASE_URL}/login` });
  await cdp.waitFor(
    `location.href.startsWith(${JSON.stringify(BASE_URL)}) && document.readyState === 'complete'`,
    "ouverture de la page de connexion",
  );
  await sleep(1000);

  await cdp.waitFor(
    "document.readyState === 'complete'",
    "chargement de la page d'entrée",
  );

  const entryPath = await cdp.evaluate("location.pathname");
  if (entryPath === "/login") {
    await cdp.waitFor(
      "document.querySelector('#email') && document.querySelector('#password')",
      "formulaire de connexion",
    );

    await cdp.evaluate(`(() => {
      const set = (selector, value) => {
        const element = document.querySelector(selector);
        const proto = element.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(proto, 'value').set.call(element, value);
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
      };
      set('#email', ${JSON.stringify(EMAIL)});
      set('#password', ${JSON.stringify(PASSWORD)});
      document.querySelector('form').requestSubmit();
      return true;
    })()`);

    await cdp.waitFor(
      "location.pathname === '/dashboard'",
      "connexion administrateur",
      60_000,
    );
    mark("Connexion ADMIN", "redirection vers /dashboard");
  } else {
    if (entryPath !== "/dashboard") {
      throw new Error(`Point d'entrée inattendu : ${entryPath}`);
    }
    mark("Session ADMIN existante", "cookie de test réutilisé");
  }

  await cdp.navigate(
    `${BASE_URL}/paiements`,
    "location.pathname === '/paiements' && document.body.innerText.includes('Paiements')",
  );
  const registerText = await cdp.evaluate("document.body.innerText");
  if (!registerText.includes("Registre") && !registerText.includes("paiement")) {
    throw new Error("Le registre des paiements ne contient pas le contenu attendu.");
  }
  const registerScreenshot = await cdp.screenshot("01-registre-paiements.png");
  mark("Registre des paiements", registerScreenshot);

  if (process.env.E2E_PAYMENT_ID) {
    const existingPaymentId = process.env.E2E_PAYMENT_ID;
    const existingPath = `/paiements/${existingPaymentId}`;
    const displayedExistingAmount = PAYMENT_AMOUNT.replace(".", ",");
    await cdp.navigate(
      `${BASE_URL}${existingPath}`,
      "document.body.innerText.includes('Paiement simulé')",
    );
    const existingDetail = await cdp.evaluate("document.body.innerText");
    const existingReference =
      existingDetail.match(/PAY-\d{4}-[A-F0-9]+/)?.[0] ?? null;
    if (!existingDetail.includes(displayedExistingAmount)) {
      throw new Error("Le montant attendu n'apparaît pas sur le détail.");
    }
    mark("Paiement existant vérifié", `${existingPath} — ${existingReference}`);

    await cdp.navigate(
      `${BASE_URL}${existingPath}/recu`,
      "/REÇU DE PAIEMENT/i.test(document.body.innerText)",
      "chargement du reçu",
    );
    const existingReceipt = await cdp.evaluate("document.body.innerText");
    for (const expected of [
      existingReference,
      VIOLATION_REFERENCE,
      displayedExistingAmount,
      EXPECTED_STATUS,
      "sans valeur officielle",
    ]) {
      if (!existingReceipt.toLowerCase().includes(expected.toLowerCase())) {
        throw new Error(`Mention absente du reçu : ${expected}`);
      }
    }
    if (existingReceipt.includes("PENDING")) {
      throw new Error("Le reçu affiche le statut technique PENDING.");
    }
    await cdp.send("Emulation.setEmulatedMedia", { media: "print" });
    const existingScreenshot = await cdp.screenshot("03-recu-paiement.png");
    const existingPdf = await cdp.printPdf("recu-paiement.pdf");
    await cdp.send("Emulation.setEmulatedMedia", { media: "" });
    mark("Reçu existant vérifié", `${existingScreenshot} + ${existingPdf}`);

    await cdp.navigate(
      `${BASE_URL}/paiements`,
      "document.body.innerText.includes('Paiements')",
    );
    const existingRegister = await cdp.evaluate("document.body.innerText");
    if (!existingRegister.includes(existingReference)) {
      throw new Error("Le paiement existant n'apparaît pas dans le registre.");
    }
    await cdp.screenshot("04-registre-apres-paiement.png");
    mark("Registre existant vérifié", existingReference);

    const existingReport = {
      baseUrl: BASE_URL,
      paymentId: existingPaymentId,
      paymentReference: existingReference,
      violationReference: VIOLATION_REFERENCE,
      amount: PAYMENT_AMOUNT,
      method: "BANK_TRANSFER",
      mode: "existing-payment",
      steps,
      artifacts: fs.readdirSync(ARTIFACTS).sort(),
      browserErrors: cdp.pageErrors,
    };
    fs.writeFileSync(
      path.join(ARTIFACTS, "e2e-result.json"),
      JSON.stringify(existingReport, null, 2),
    );
    console.log("\nE2E_RESULT " + JSON.stringify(existingReport, null, 2));
    ws.close();
    return;
  }

  await cdp.navigate(
    `${BASE_URL}/paiements/nouveau?infraction=${VIOLATION_REFERENCE}`,
    "document.querySelector('#violation-reference')",
  );
  await cdp.waitFor(
    "Object.keys(document.querySelector('#violation-reference')).some((key) => key.startsWith('__reactProps'))",
    "hydratation du formulaire de paiement",
    60_000,
  );
  await cdp.evaluate(`(() => {
    const value = document.querySelector('#violation-reference').value;
    if (value.trim().toUpperCase() !== ${JSON.stringify(VIOLATION_REFERENCE)}) {
      throw new Error('Référence préremplie inattendue : ' + value);
    }
    return true;
  })()`);

  for (let attempt = 0; attempt < 20; attempt += 1) {
    const clicked = await cdp.evaluate(`(() => {
      const form = document.querySelector('#violation-reference').closest('form');
      const button = form.querySelector('button[type="submit"]');
      if (!button) throw new Error('Bouton de recherche introuvable');
      if (button.disabled) return false;
      button.click();
      return true;
    })()`);
    await sleep(clicked ? 1000 : 500);
    const state = await cdp.evaluate(`({
      preview: Boolean(document.querySelector('#amount')) && !document.querySelector('#amount').disabled,
      lookupError: document.querySelector('#lookup-error')?.textContent ?? null,
      reactProps: Object.keys(document.querySelector('#violation-reference')).filter((key) => key.startsWith('__reactProps')).length,
      value: document.querySelector('#violation-reference').value,
      busy: document.querySelector('#violation-reference').closest('form').querySelector('button[type="submit"]').disabled,
    })`);
    console.log(
      `  recherche ${attempt + 1}: clic=${clicked} valeur=${state.value} react=${state.reactProps} occupé=${state.busy} aperçu=${state.preview}`,
    );
    if (state.lookupError) throw new Error(`Recherche refusée : ${state.lookupError}`);
    if (state.preview) break;
    if (attempt === 19) {
      throw new Error("L'aperçu du procès-verbal ne s'est pas chargé après la recherche.");
    }
  }

  await cdp.waitFor(
    "document.body.innerText.includes('Solde restant') && document.querySelector('#amount') && !document.querySelector('#amount').disabled",
    "aperçu de l'infraction et solde",
  );
  const previewText = await cdp.evaluate("document.body.innerText");
  if (!previewText.includes(EXPECTED_FINE)) {
    throw new Error(`Le solde initial de ${EXPECTED_FINE} EUR n'est pas affiché.`);
  }
  mark("Aperçu du PV", `solde ${EXPECTED_FINE} EUR chargé côté serveur`);

  await cdp.evaluate(`(() => {
    const amount = document.querySelector('#amount');
    const amountSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    amountSetter.call(amount, ${JSON.stringify(PAYMENT_AMOUNT)});
    amount.dispatchEvent(new Event('input', { bubbles: true }));
    amount.dispatchEvent(new Event('change', { bubbles: true }));

    const method = document.querySelector('#paymentMethod');
    const selectSetter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
    selectSetter.call(method, 'BANK_TRANSFER');
    method.dispatchEvent(new Event('change', { bubbles: true }));

    const notes = document.querySelector('#notes');
    const textareaSetter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    textareaSetter.call(notes, ${JSON.stringify(NOTES)});
    notes.dispatchEvent(new Event('input', { bubbles: true }));
    notes.dispatchEvent(new Event('change', { bubbles: true }));

    document.querySelector('input[name="confirmed"]').click();
    return true;
  })()`);

  await cdp.waitFor(
    `document.querySelector('input[name="confirmed"]').checked && document.querySelector('#amount').value === ${JSON.stringify(PAYMENT_AMOUNT)}`,
    "formulaire de paiement rempli",
  );

  await cdp.evaluate(`(() => {
    const button = [...document.querySelectorAll('button')].find((item) =>
      item.textContent.includes('Confirmer le paiement'),
    );
    if (!button || button.disabled) throw new Error('Bouton de confirmation indisponible');
    button.click();
    return true;
  })()`);

  await cdp.waitFor(
    "/^\\/paiements\\/[^/]+$/.test(location.pathname) && location.pathname !== '/paiements/nouveau' && document.body.innerText.includes('Paiement simulé')",
    "création du paiement et redirection",
    60_000,
  );

  const detailPath = await cdp.evaluate("location.pathname");
  const paymentId = detailPath.split("/").pop();
  const detailText = await cdp.evaluate("document.body.innerText");
  const paymentReference =
    detailText.match(/PAY-\d{4}-[A-F0-9]+/)?.[0] ?? null;
  const displayedAmount = PAYMENT_AMOUNT.replace(".", ",");
  if (!detailText.includes(displayedAmount)) {
    throw new Error(`Le montant de ${displayedAmount} EUR n'apparaît pas sur le détail.`);
  }
  if (!detailText.includes(VIOLATION_REFERENCE)) {
    throw new Error("La référence du procès-verbal n'apparaît pas sur le détail.");
  }
  if (!detailText.includes("paiement simulé a été enregistré")) {
    throw new Error("Le bandeau de confirmation du paiement est absent.");
  }
  const detailScreenshot = await cdp.screenshot("02-detail-paiement.png");
  mark("Paiement partiel enregistré", `${detailPath} — ${detailScreenshot}`);

  await cdp.navigate(
    `${BASE_URL}/paiements/${paymentId}/recu`,
    "/REÇU DE PAIEMENT/i.test(document.body.innerText)",
    "chargement du reçu de paiement",
  );
  const receiptText = await cdp.evaluate("document.body.innerText");
  for (const expected of [
    "SIGSIR",
    VIOLATION_REFERENCE,
    displayedAmount,
    "Paiement simulé",
    "sans valeur officielle",
  ]) {
    if (!receiptText.toLowerCase().includes(expected.toLowerCase())) {
      throw new Error(`Mention absente du reçu : ${expected}`);
    }
  }
  await cdp.send("Emulation.setEmulatedMedia", { media: "print" });
  const receiptScreenshot = await cdp.screenshot("03-recu-paiement.png");
  const receiptPdf = await cdp.printPdf("recu-paiement.pdf");
  await cdp.send("Emulation.setEmulatedMedia", { media: "" });
  mark("Reçu imprimable", `${receiptScreenshot} + ${receiptPdf}`);

  await cdp.navigate(
    `${BASE_URL}/paiements`,
    "document.body.innerText.includes('Paiements')",
  );
  const refreshed = await cdp.evaluate("document.body.innerText");
  if (!refreshed.includes(displayedAmount)) {
    throw new Error("Le paiement créé n'apparaît pas dans le registre.");
  }
  const listScreenshot = await cdp.screenshot("04-registre-apres-paiement.png");
  mark("Registre rafraîchi", listScreenshot);

  if (cdp.pageErrors.length > 0) {
    throw new Error(
      `Erreurs navigateur détectées :\n${cdp.pageErrors.join("\n")}`,
    );
  }

  const report = {
    baseUrl: BASE_URL,
    paymentId,
    paymentReference,
    violationReference: VIOLATION_REFERENCE,
    amount: PAYMENT_AMOUNT,
    method: "BANK_TRANSFER",
    steps,
    artifacts: fs.readdirSync(ARTIFACTS).sort(),
    browserErrors: cdp.pageErrors,
  };
  fs.writeFileSync(
    path.join(ARTIFACTS, "e2e-result.json"),
    JSON.stringify(report, null, 2),
  );
  console.log("\nE2E_RESULT " + JSON.stringify(report, null, 2));
  ws.close();
}

main().catch((error) => {
  console.error("E2E_FAILED", error);
  process.exit(1);
});
