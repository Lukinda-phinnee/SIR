/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("node:fs");
const path = require("node:path");
require("dotenv").config();
const { Client } = require("pg");

const BASE_URL = process.env.E2E_BASE_URL ?? "http://127.0.0.1:3001";
const CDP_URL = process.env.E2E_CDP_URL ?? "http://127.0.0.1:9222";
const ARTIFACTS = path.join(process.cwd(), "e2e-artifacts");
const ADMIN_EMAIL = process.env.E2E_EMAIL ?? "admin@sigsir.local";
const PASSWORD = process.env.E2E_PASSWORD ?? "SigsirDemo!2026";
const OFFICER_EMAIL = "agent.bernard@sigsir.local";
const RUN_ID = Date.now().toString(36);
const TEST_EMAIL = `e2e.utilisateur.${RUN_ID}@sigsir.test`;

fs.mkdirSync(ARTIFACTS, { recursive: true });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function createTarget() {
  const response = await fetch(`${CDP_URL}/json/new?about:blank`, {
    method: "PUT",
  });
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
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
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
        // Navigation en cours : nouvel essai.
      }
      await sleep(250);
    }
    const body = await this.evaluate(
      "document.body ? document.body.innerText.slice(0, 1500) : ''",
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
}

function setInputExpression(selector, value) {
  return `(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    if (!element) throw new Error('Champ introuvable : ' + ${JSON.stringify(selector)});
    const proto = element.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : element.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(element, ${JSON.stringify(value)});
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`;
}

async function clickButton(cdp, text, scope = "document") {
  const clicked = await cdp.evaluate(`(() => {
    const root = ${scope};
    const button = [...root.querySelectorAll('button')].find((item) =>
      item.textContent.trim().includes(${JSON.stringify(text)}),
    );
    if (!button) throw new Error('Bouton introuvable : ' + ${JSON.stringify(text)});
    if (button.disabled) throw new Error('Bouton désactivé : ' + ${JSON.stringify(text)});
    button.click();
    return true;
  })()`);
  if (!clicked) throw new Error(`Clic impossible : ${text}`);
}

async function authenticate(email, password) {
  const response = await fetch(`${BASE_URL}/api/auth/sign-in/email`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
    },
    body: JSON.stringify({ email, password }),
    redirect: "manual",
  });
  if (!response.ok) {
    throw new Error(`Connexion API refusée (${response.status}) pour ${email}`);
  }
  const cookies = response.headers.getSetCookie?.() ?? [];
  if (cookies.length === 0) {
    throw new Error("Aucun cookie de session renvoyé par Better Auth.");
  }
  return cookies.map((value) => value.split(";")[0]).join("; ");
}

async function cleanupUser() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL_UNPOOLED,
  });
  await client.connect();
  try {
    const found = await client.query('select id from "User" where email = $1', [
      TEST_EMAIL,
    ]);
    for (const row of found.rows) {
      await client.query(
        'delete from "ActivityLog" where "entityId" = $1 or "userId" = $1',
        [row.id],
      );
      await client.query('delete from "Session" where "userId" = $1', [row.id]);
      await client.query('delete from "Account" where "userId" = $1', [row.id]);
      await client.query('delete from "User" where id = $1', [row.id]);
    }
  } finally {
    await client.end();
  }
}

async function main() {
  const target = await createTarget();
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

  try {
    await cdp.send("Page.navigate", { url: `${BASE_URL}/login` });
    await cdp.waitFor(
      "document.readyState === 'complete'",
      "ouverture de la page de connexion",
    );
    await sleep(700);
    const entryPath = await cdp.evaluate("location.pathname");
    if (entryPath === "/login") {
      await cdp.evaluate(setInputExpression("#email", ADMIN_EMAIL));
      await cdp.evaluate(setInputExpression("#password", PASSWORD));
      await cdp.evaluate("document.querySelector('form').requestSubmit(); true");
      await cdp.waitFor(
        "location.pathname === '/dashboard'",
        "connexion administrateur",
        60_000,
      );
      mark("Connexion ADMIN", "redirection vers /dashboard");
    } else if (entryPath === "/dashboard") {
      mark("Session ADMIN existante", "cookie de test réutilisé");
    } else {
      throw new Error(`Point d'entrée inattendu : ${entryPath}`);
    }

    await cdp.navigate(
      `${BASE_URL}/utilisateurs`,
      "document.body.innerText.includes('Utilisateurs') && document.body.innerText.includes('Créer un utilisateur')",
    );
    const listText = await cdp.evaluate("document.body.innerText");
    if (!listText.includes("admin@sigsir.local")) {
      throw new Error("Le compte administrateur n'apparaît pas dans la liste.");
    }
    const listScreenshot = await cdp.screenshot("05-utilisateurs.png");
    mark("Liste des utilisateurs", listScreenshot);

    await cdp.evaluate(`(() => {
      const link = document.querySelector('a[href="/utilisateurs/nouveau"]');
      if (!link) throw new Error('Lien de création introuvable');
      link.click();
      return true;
    })()`);
    await cdp.waitFor(
      "location.pathname === '/utilisateurs/nouveau' && document.querySelector('#firstName')",
      "formulaire de création",
    );
    await sleep(700);

    await cdp.evaluate(setInputExpression("#firstName", "Esther"));
    await cdp.evaluate(setInputExpression("#lastName", `Mbuyi${RUN_ID}`));
    await cdp.evaluate(setInputExpression("#email", TEST_EMAIL));
    await cdp.evaluate(setInputExpression("#password", "MotDePasseE2E123"));
    await cdp.evaluate(
      setInputExpression("#confirmPassword", "MotDePasseE2E123"),
    );
    await cdp.evaluate(setInputExpression("#role", "OFFICER"));
    await clickButton(cdp, "Créer le compte");

    await cdp.waitFor(
      "/^\\/utilisateurs\\/[^/]+$/.test(location.pathname) && document.body.innerText.includes('compte utilisateur a été créé')",
      "création du compte et redirection",
      60_000,
    );
    const userId = await cdp.evaluate("location.pathname.split('/').pop()");
    const createdText = await cdp.evaluate("document.body.innerText");
    for (const expected of [TEST_EMAIL, "Agent", "Compte actif"]) {
      if (!createdText.includes(expected)) {
        throw new Error(`Élément absent de la fiche créée : ${expected}`);
      }
    }
    const createdScreenshot = await cdp.screenshot("06-utilisateur-detail.png");
    mark("Compte créé", `${userId} — ${createdScreenshot}`);

    await cdp.evaluate(setInputExpression("#firstName", "Esther"));
    await cdp.evaluate(setInputExpression("#lastName", `MbuyiModifie${RUN_ID}`));
    await clickButton(cdp, "Enregistrer les modifications");
    await cdp.waitFor(
      "document.body.innerText.includes('compte utilisateur a été modifié')",
      "modification du compte",
      60_000,
    );
    if (
      !(await cdp.evaluate("document.body.innerText")).includes(
        `MbuyiModifie${RUN_ID}`,
      )
    ) {
      throw new Error("Le nom modifié n'apparaît pas sur la fiche.");
    }
    mark("Compte modifié", "nom de famille mis à jour");

    await clickButton(cdp, "Désactiver le compte");
    await cdp.waitFor(
      "document.querySelector('[role=\"alertdialog\"]')",
      "confirmation de désactivation",
    );
    await clickButton(
      cdp,
      "Désactiver",
      "document.querySelector('[role=\"alertdialog\"]')",
    );
    await cdp.waitFor(
      "document.body.innerText.includes('compte utilisateur a été désactivé') && document.body.innerText.includes('Compte inactif')",
      "désactivation du compte",
      60_000,
    );
    mark("Compte désactivé", "sessions révoquées, données conservées");

    await clickButton(cdp, "Réactiver le compte");
    await cdp.waitFor(
      "document.querySelector('[role=\"alertdialog\"]')",
      "confirmation de réactivation",
    );
    await clickButton(
      cdp,
      "Réactiver",
      "document.querySelector('[role=\"alertdialog\"]')",
    );
    await cdp.waitFor(
      "document.body.innerText.includes('compte utilisateur a été réactivé') && document.body.innerText.includes('Compte actif')",
      "réactivation du compte",
      60_000,
    );
    mark("Compte réactivé", "statut actif restauré");

    await cdp.navigate(
      `${BASE_URL}/utilisateurs?q=${encodeURIComponent(TEST_EMAIL)}`,
      "document.body.innerText.includes('Résultats') || document.body.innerText.includes('compte')",
    );
    const searchText = await cdp.evaluate("document.body.innerText");
    if (!searchText.includes(TEST_EMAIL)) {
      throw new Error("La recherche par e-mail ne retrouve pas le compte.");
    }
    const searchScreenshot = await cdp.screenshot(
      "07-utilisateurs-recherche.png",
    );
    mark("Recherche utilisateur", searchScreenshot);

    const officerCookie = await authenticate(OFFICER_EMAIL, PASSWORD);
    for (const guarded of ["/utilisateurs", "/utilisateurs/nouveau"]) {
      const response = await fetch(`${BASE_URL}${guarded}`, {
        headers: { cookie: officerCookie },
        redirect: "manual",
      });
      const location = response.headers.get("location") ?? "";
      const refused =
        [302, 303, 307, 308].includes(response.status) &&
        location.includes("/acces-refuse");
      if (!refused) {
        throw new Error(
          `Un agent peut accéder à ${guarded} (statut ${response.status}, redirection ${location || "aucune"}).`,
        );
      }
    }
    mark("Contrôle d'accès agent", "redirection vers /acces-refuse");

    const db = new Client({
      connectionString: process.env.DATABASE_URL_UNPOOLED,
    });
    await db.connect();
    const stored = await db.query(
      'select "isActive", role, name, email from "User" where id = $1',
      [userId],
    );
    await db.end();
    if (stored.rows.length !== 1) throw new Error("Compte absent de PostgreSQL.");
    if (stored.rows[0].isActive !== true) {
      throw new Error("Le compte n'est pas actif après réactivation.");
    }
    if (stored.rows[0].role !== "OFFICER") {
      throw new Error("Le rôle stocké n'est pas OFFICER.");
    }

    const audit = await (async () => {
      const client = new Client({
        connectionString: process.env.DATABASE_URL_UNPOOLED,
      });
      await client.connect();
      const result = await client.query(
        'select action from "ActivityLog" where "entityId" = $1 order by "createdAt"',
        [userId],
      );
      await client.end();
      return result.rows.map((row) => row.action);
    })();
    const expectedActions = [
      "USER_CREATED",
      "USER_UPDATED",
      "USER_DEACTIVATED",
      "USER_ACTIVATED",
    ];
    for (const action of expectedActions) {
      if (!audit.includes(action)) {
        throw new Error(`Événement d'audit absent : ${action}`);
      }
    }
    mark("Journal d'audit", audit.join(", "));

    if (cdp.pageErrors.length > 0) {
      throw new Error(
        `Erreurs navigateur détectées :\n${cdp.pageErrors.join("\n")}`,
      );
    }

    const report = {
      baseUrl: BASE_URL,
      testEmail: TEST_EMAIL,
      userId,
      steps,
      auditActions: audit,
      artifacts: fs.readdirSync(ARTIFACTS).sort(),
      browserErrors: cdp.pageErrors,
    };
    fs.writeFileSync(
      path.join(ARTIFACTS, "e2e-users-result.json"),
      JSON.stringify(report, null, 2),
    );
    console.log("\nE2E_USERS_RESULT " + JSON.stringify(report, null, 2));
  } finally {
    ws.close();
    await cleanupUser();
  }
}

main().catch((error) => {
  console.error("E2E_USERS_FAILED", error);
  process.exitCode = 1;
});
