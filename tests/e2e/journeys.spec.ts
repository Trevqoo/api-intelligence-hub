import { test, expect } from '@playwright/test';

const RUN_ID = Date.now().toString(36);

test.describe('API Intelligence Hub — Complete E2E Journeys A–I', () => {
  test('Journey A & I — Public Website, Bilingual Switching & Demo Entry', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Understand Every API Interaction/i })).toBeVisible();

    // Switch to French on homepage
    await page.getByRole('button', { name: 'FR', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Comprenez chaque interaction API/i })).toBeVisible();

    // Explore features in French
    await page.goto('/features');
    await expect(page.getByRole('heading', { name: /Chaque fonctionnalité conçue/i })).toBeVisible();

    // Switch back to English and open Demo
    await page.getByRole('button', { name: 'EN', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Every Capability Built/i })).toBeVisible();
    await page.goto('/demo');
    await expect(page.getByText(/Interactive Live Demo Sandbox/i).first()).toBeVisible();
  });

  test('Journey G — Public Demo Without Login, Scenario Switching, State Edit & Reset Demo', async ({ page }) => {
    await page.goto('/demo');
    await expect(page.getByText(/Interactive Live Demo Sandbox/i).first()).toBeVisible();
    await expect(page.getByText(/API Intelligence Overview/i)).toBeVisible();

    // Switch scenario to Authentication Problems
    await page.locator('#demo-scenario-select').selectOption('auth_problems');
    await expect(page.getByText(/Active Demo Scenario: Authentication Problems/i)).toBeVisible();

    // Open Seller Directory & inspect Riviera Boat Charters
    await page.goto('/demo/sellers');
    await expect(page.getByText('Riviera Boat Charters')).toBeVisible();
    await page.getByRole('link', { name: 'Riviera Boat Charters' }).click();
    await expect(page.getByRole('heading', { name: 'Riviera Boat Charters' })).toBeVisible();

    // Add temporary note on demo seller
    await page.getByRole('tab', { name: /Internal Notes/i }).click();
    const noteBody = `Demo transient check ${RUN_ID}`;
    await page.locator('textarea').fill(noteBody);
    await page.getByRole('button', { name: /Save Note/i }).click();
    await expect(page.getByText(noteBody)).toBeVisible();

    // Reset Demo and verify scenario and notes restore cleanly
    await page.getByRole('button', { name: /Reset Demo/i }).click();
    await expect(page.locator('#demo-scenario-select')).toHaveValue('seller_investigation');
    await expect(page.getByText(noteBody)).not.toBeVisible();
  });

  test('Journeys B, C, D, E, F, I — Full Authenticated SaaS Lifecycle + Persistence', async ({ page }) => {
    test.setTimeout(60000);
    const email = `e2e.${RUN_ID}@horizon-experiences.test`;
    const password = 'EnterpriseUser2026!';
    const orgName = `Horizon Org ${RUN_ID}`;

    // Journey B: Registration -> Email Verification -> Onboarding -> Org Creation
    await page.goto('/auth/sign-up');
    await page.getByLabel(/Full name/i).fill('Claire Laurent');
    await page.getByLabel(/Work email/i).fill(email);
    await page.getByLabel(/^Password$/i).fill(password);
    await page.getByLabel(/Confirm password/i).fill(password);
    await page.getByRole('button', { name: /Create Account/i }).click();

    await page.waitForURL(/\/auth\/verify-email/);
    await page.getByRole('button', { name: /Verify Email Now/i }).click();
    await expect(page.getByText(/Email verified/i)).toBeVisible();

    await page.getByRole('button', { name: /Continue to Onboarding/i }).click();
    await page.waitForURL(/\/onboarding/);

    // Step 1 -> 2 -> 3 -> 4 -> 5 -> 6
    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByLabel(/Organization name/i).fill(orgName);
    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByRole('button', { name: /Continue/i }).click();
    // Choose Upload API Logs
    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByRole('button', { name: /Launch Dashboard/i }).click();

    await page.waitForURL(/\/dashboard/);

    // Journey C: Data Ingestion (Upload sample CSV & verify events + redaction + classification)
    await page.goto('/dashboard/ingestion');
    await expect(page.getByRole('heading', { name: /Data Ingestion/i })).toBeVisible();
    await page.getByRole('button', { name: /Validate, Normalize & Import/i }).click();
    await expect(page.getByText(/Accepted:/i)).toBeVisible({ timeout: 15000 });

    // Also load starter sample dataset so we have rich sellers & anomalies
    const synRes = await page.request.post('/api/ingest/synthetic');
    expect(synRes.ok()).toBe(true);

    // Inspect Event Explorer
    await page.goto('/dashboard/events');
    await expect(page.getByRole('heading', { name: /API Event Explorer/i })).toBeVisible();
    await expect(page.getByText('/v2/reservations').first()).toBeVisible();

    // Journey D: Seller Monitoring -> Search -> Open Profile -> Inspect tabs
    await page.goto('/dashboard/sellers');
    await expect(page.getByRole('heading', { name: /Seller API Intelligence Center/i })).toBeVisible();
    await page.getByPlaceholder(/Search seller/i).fill('Harbor Sightseeing');
    await page.getByRole('link', { name: 'Harbor Sightseeing Cruises' }).click();
    await expect(page.getByRole('heading', { name: 'Harbor Sightseeing Cruises' })).toBeVisible();
    await page.getByRole('tab', { name: /API Activity/i }).click();
    await page.getByRole('tab', { name: /Health Analytics/i }).click();

    // Journey E: Investigation -> Open Alert -> Add Note -> Change Status -> Reload Persistence
    await page.goto('/dashboard/alerts');
    await expect(page.getByRole('heading', { name: /Intelligent Alerts/i })).toBeVisible();
    const persistedNote = `Confirmed partner key rotation on ${RUN_ID}`;
    await page.getByLabel(/Add Investigation Note/i).fill(persistedNote);
    await page.getByRole('button', { name: /Save Note/i }).click();
    await expect(page.getByText(persistedNote)).toBeVisible();

    await page.getByLabel(/Investigation Status/i).selectOption('investigating');
    await page.reload();
    await expect(page.getByText(persistedNote)).toBeVisible();
    await expect(page.getByLabel(/Investigation Status/i)).toHaveValue('investigating');

    // Journey F: API Policies -> Simulate Quota -> Create & Save Draft
    await page.goto('/dashboard/policies');
    await expect(page.getByRole('heading', { name: /API Policies/i })).toBeVisible();
    await page.getByRole('button', { name: /Simulate Against Historical Events/i }).click();
    await expect(page.getByText(/Evaluated Requests/i)).toBeVisible();

    await page.getByRole('button', { name: /Create Policy Draft/i }).click();
    await page.getByLabel(/Policy Name/i).fill(`RPM Guard ${RUN_ID}`);
    await page.getByRole('button', { name: /Save Draft/i }).click();
    await expect(page.getByText(`RPM Guard ${RUN_ID}`)).toBeVisible();

    // AI Assistant bilingual check
    await page.goto('/dashboard/ai');
    await page.getByRole('button', { name: /Which sellers used the API most/i }).click();
    await expect(page.getByText(/Verified Evidence/i)).toBeVisible();

    // Journey I: Switch to French inside Authenticated Dashboard
    await page.getByRole('button', { name: 'FR', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Assistant d'intelligence IA/i })).toBeVisible();
    await page.getByRole('button', { name: 'EN', exact: true }).click();
  });

  test('Journey H — Security: Unauthorized Access & Cross-Organization Tenant Isolation', async ({ browser }) => {
    // 1. Unauthenticated request to protected workspace API is rejected with 401
    const anonCtx = await browser.newContext();
    const unauthRes = await anonCtx.request.get('/api/workspace/state');
    expect(unauthRes.status()).toBe(401);
    await anonCtx.close();

    // 2. Two independent users with separate organizations cannot access each other's orgs
    const ctxA = await browser.newContext();
    const ctxB = await browser.newContext();

    const regA = await ctxA.request.post('/api/auth/sign-up', {
      data: { name: 'Tenant Alpha', email: `alpha.${RUN_ID}@sec.test`, password: 'SecurePassword2026!' },
    });
    expect(regA.status()).toBe(201);
    const orgARes = await ctxA.request.post('/api/organizations', {
      data: { name: `Alpha Corp ${RUN_ID}` },
    });
    const orgAId = (await orgARes.json()).organization.id as string;

    const regB = await ctxB.request.post('/api/auth/sign-up', {
      data: { name: 'Tenant Beta', email: `beta.${RUN_ID}@sec.test`, password: 'SecurePassword2026!' },
    });
    expect(regB.status()).toBe(201);
    const orgBRes = await ctxB.request.post('/api/organizations', {
      data: { name: `Beta Corp ${RUN_ID}` },
    });
    const orgBId = (await orgBRes.json()).organization.id as string;

    // User A attempts to read Org B workspace state -> MUST be 403 Forbidden
    const crossRead = await ctxA.request.get(`/api/workspace/state?orgId=${encodeURIComponent(orgBId)}`);
    expect(crossRead.status()).toBe(403);

    // User A attempts to switch into Org B -> MUST be 403 Forbidden
    const crossSwitch = await ctxA.request.post('/api/organizations/switch', {
      data: { organizationId: orgBId },
    });
    expect(crossSwitch.status()).toBe(403);

    // User A attempts to list Org B members -> MUST be 403 Forbidden
    const crossMembers = await ctxA.request.get(`/api/organizations/${encodeURIComponent(orgBId)}/members`);
    expect(crossMembers.status()).toBe(403);

    // User A can still access Org A cleanly -> 200 OK
    const ownRead = await ctxA.request.get(`/api/workspace/state?orgId=${encodeURIComponent(orgAId)}`);
    expect(ownRead.status()).toBe(200);

    await ctxA.close();
    await ctxB.close();
  });

  test('Journey J — Dual-Mode Business/Technical Dashboard, Visual Proofs, Ctrl+K Palette & Zero FR Leaks', async ({ page }) => {
    test.setTimeout(60000);

    // 1. Homepage Before/After interactive illustration
    await page.goto('/');
    await page.getByRole('button', { name: /Before: Raw Logs/i }).click();
    await expect(page.getByText(/Hard to read for Customer Success/i)).toBeVisible();
    await page.getByRole('button', { name: /After: Clear View/i }).click();
    await expect(page.getByText(/Traffic Spike Detected/i)).toBeVisible();

    // 2. Demo Overview: starts in Business View, switches to Technical View, Guided Walkthrough visible
    await page.goto('/demo');
    await expect(page.getByText(/3-Step Interactive Walkthrough/i)).toBeVisible();
    await expect(page.getByText(/Most Active Sellers/i)).toBeVisible();

    await page.getByRole('button', { name: 'Technical View', exact: true }).click();
    await expect(page.getByText(/P50 \(ms\)|Response Latency/i).first()).toBeVisible();
    await page.getByRole('button', { name: 'Business View', exact: true }).click();

    // 3. Ctrl+K Command Palette search & jump to Riviera Boat Charters
    await page.keyboard.press('Control+k');
    const paletteInput = page.getByPlaceholder(/Jump to a page, seller/i);
    await expect(paletteInput).toBeVisible();
    await paletteInput.fill('Riviera Boat');
    await page.getByRole('button', { name: /Riviera Boat Charters/i }).first().click();
    await expect(page.getByRole('heading', { name: 'Riviera Boat Charters' })).toBeVisible();

    // 4. Seller Profile "More" dropdown unlocks secondary tabs without scroll overflow
    await page.getByRole('button', { name: /^More$/i }).click();
    await page.getByRole('tab', { name: /Reports/i }).click();
    await expect(page.getByRole('button', { name: /Download Markdown Report/i })).toBeVisible();

    // 5. Alerts Visual Proof Card & Collapsible JSON
    await page.goto('/demo/alerts');
    await expect(page.getByText(/Comparison: Observed vs. Normal Baseline/i)).toBeVisible();
    await page.getByRole('button', { name: /View Technical Raw JSON/i }).click();
    await expect(page.getByText(/rule_code:/i)).toBeVisible();

    // 6. Policies Interactive Threshold Playground
    await page.goto('/demo/policies');
    await expect(page.getByText(/Interactive Threshold Preview/i)).toBeVisible();

    // 7. Full French Localization Audit (zero English leaks across core modules)
    await page.goto('/demo');
    await page.getByRole('button', { name: 'FR', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tableau de bord d'intelligence API/i })).toBeVisible();
    await expect(page.getByText(/Parcours guidé en 3 étapes/i)).toBeVisible();
    const overviewBody = await page.locator('main').innerText();
    expect(overviewBody).not.toContain('VOLUME_SPIKE_BASELINE');
    expect(overviewBody).not.toContain('Health 91/100');
    expect(overviewBody).not.toContain('seller investigation');

    // Open Evidence Drawer in FR
    await page.getByRole('button', { name: /Examiner les preuves/i }).click();
    await expect(page.getByText(/Total requêtes/i)).toBeVisible();
    await page.getByRole('button', { name: /Fermer le panneau/i }).click();

    // Check Sellers & Profile in FR
    await page.goto('/demo/sellers/ds_04');
    await page.getByRole('tab', { name: /Santé technique/i }).click();
    const healthBody = await page.locator('main').innerText();
    expect(healthBody).not.toContain('Auth Error Rate');
    expect(healthBody).not.toContain('Webhook Failure');

    // Check Policies in FR
    await page.goto('/demo/policies');
    const policiesBody = await page.locator('main').innerText();
    expect(policiesBody).not.toContain('active_local_evaluator');
    expect(policiesBody).not.toContain('Rollback plan:');

    // Check AI Copilot in FR (visual starter cards + verified telemetry badge)
    await page.goto('/demo/ai');
    await expect(page.getByText(/Diagnostics rapides en un clic/i)).toBeVisible();
    await page.getByRole('button', { name: /Classement des vendeurs/i }).click();
    await expect(page.getByText(/Calculé sur données vérifiées/i)).toBeVisible();
    const aiBody = await page.locator('main').innerText();
    expect(aiBody).not.toContain('deterministic-evidence-v1');

    // Restore EN cleanly
    await page.getByRole('button', { name: 'EN', exact: true }).click();
  });
});
