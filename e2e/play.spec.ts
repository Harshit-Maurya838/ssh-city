import { expect, type Page, test } from "@playwright/test";
import { HOST, PASSWORD, USER } from "../src/sim/facts";

const CONNECT = `ssh ${USER}@${HOST}`;
const CONNECT_CHIPS = ["ssh", USER, "@", HOST];

let errors: string[];

test.beforeEach(async ({ page }) => {
  errors = [];
  // Only Vercel serves the analytics script. Here it would be a 404 error.
  await page.route("**/_vercel/insights/**", (route) =>
    route.fulfill({ contentType: "text/javascript", body: "" }),
  );
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

async function open(page: Page, level: number) {
  await page.goto(`/play/${level}`);
  // The 3D view is there, not the message that takes its place.
  await expect(page.locator("canvas")).toBeVisible();
}

/** Taps the chips on the phone, and types on the laptop. */
async function send(page: Page, text: string, chips = [text]) {
  const run = page.getByRole("button", { name: "Run" });
  const input = page.locator("#command-line");
  // The game takes no input while an animation plays.
  await expect(run).toBeEnabled();
  if (test.info().project.name === "phone") {
    for (const chip of chips) {
      await page.getByRole("button", { name: chip, exact: true }).tap();
    }
    await expect(input).toHaveValue(text);
    await run.tap();
  } else {
    await input.fill(text);
    await input.press("Enter");
  }
}

/** Waits for the result, whose main button has the focus. */
async function expectResult(page: Page, title: string, button: string) {
  const dialog = page.getByRole("dialog", { name: title });
  await expect(dialog).toBeVisible();
  const main = dialog.getByText(button, { exact: true });
  await expect(main).toBeFocused();
  return main;
}

test("level 1: log in with a password", async ({ page }) => {
  await open(page, 1);
  await send(page, CONNECT, CONNECT_CHIPS);
  await send(page, "yes");
  await send(page, PASSWORD);

  const next = await expectResult(page, "You logged in", "Play level 2");
  await next.click();
  await expect(page).toHaveURL("/play/2");
  await expect(
    page.getByRole("heading", { name: "Visit the tower again" }),
  ).toBeVisible();
});

test("level 2: lose to the copycat, then catch it", async ({ page }) => {
  await open(page, 2);
  await send(page, CONNECT, CONNECT_CHIPS);
  await send(page, `ssh-keygen -R ${HOST}`);
  await send(page, CONNECT);
  await send(page, "yes");
  await send(page, PASSWORD);
  const again = await expectResult(
    page,
    "The copycat has your password",
    "Try again",
  );
  await again.click();

  await send(page, CONNECT, CONNECT_CHIPS);
  await page.getByRole("button", { name: "Ask the admin" }).click();
  await send(page, CONNECT, CONNECT_CHIPS);
  await send(page, PASSWORD);
  await expectResult(page, "You caught the copycat", "Play level 3");
});

test("level 3: log in with a key", async ({ page }) => {
  await open(page, 3);
  await send(page, "ssh-keygen -t ed25519", ["ssh-keygen", "-t", "ed25519"]);
  await send(page, `ssh-copy-id ${USER}@${HOST}`, ["ssh-copy-id", USER, "@", HOST]);
  await send(page, PASSWORD);
  await send(page, CONNECT, CONNECT_CHIPS);
  await expectResult(page, "No more passwords", "Play from level 1");
});
