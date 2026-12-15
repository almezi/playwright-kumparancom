import type { Locator } from 'playwright';
import { BasePage } from './BasePage';

/** How long to wait for the optional logout confirmation before assuming there is none. */
const CONFIRM_DIALOG_WAIT_MS = 2000;

/** Login page and logged-in header. Locators follow docs/locator-map.md. */
export class LoginPage extends BasePage {
  /** Email input. No data-qa-id; fallback: ARIA role and name, then placeholder. */
  get emailInput(): Locator {
    return this.page.getByRole('textbox', { name: 'Email' }).or(this.page.getByPlaceholder('Email')).first();
  }

  /** Password input. No data-qa-id and no textbox role; fallback: placeholder. */
  get passwordInput(): Locator {
    return this.page.getByPlaceholder('Password');
  }

  /** Submit button, `data-qa-id="btn-save"`. Mobile keeps it disabled until Turnstile passes. */
  get submitButton(): Locator {
    return this.qaOr('btn-save', this.page.getByRole('button', { name: 'Masuk', exact: true }));
  }

  /** Validation message. No data-qa-id; fallback: visible text scoped to `main-section`. */
  message(text: string): Locator {
    return this.qa('main-section').getByText(text).first();
  }

  /** "Masuk" link of the logged-out header. Desktop: in `header`; mobile: only in the burger drawer. */
  get headerLoginLink(): Locator {
    const scope = this.profileName === 'desktop' ? this.page.locator('header') : this.page.locator('body');
    return scope.getByRole('link', { name: 'Masuk', exact: true }).first();
  }

  async open(path: string): Promise<void> {
    await this.goto(path);
    await this.emailInput.waitFor({ state: 'visible' });
  }

  async fillEmail(value: string): Promise<void> {
    await this.emailInput.fill(value);
  }

  async fillPassword(value: string): Promise<void> {
    await this.passwordInput.fill(value);
  }

  /** Submit the form: click the button when enabled, otherwise press Enter in the password field. */
  async submit(): Promise<void> {
    const button = this.submitButton;
    await button.waitFor({ state: 'visible' });
    if (await button.isEnabled()) {
      await button.click();
    } else {
      await this.passwordInput.press('Enter');
    }
  }

  /** Fill both fields and move focus away so field validation runs, without submitting. */
  async fillForm(email: string, password: string): Promise<void> {
    await this.fillEmail(email);
    await this.fillPassword(password);
    await this.passwordInput.blur();
  }

  /** Fill and submit the form without asserting the outcome. */
  async submitForm(email: string, password: string): Promise<void> {
    await this.fillForm(email, password);
    await this.submit();
  }

  /** Log in with real credentials and wait until the browser leaves `/login`. */
  async login(email: string, password: string): Promise<void> {
    await this.open('/login');
    await this.submitForm(email, password);
    await this.page.waitForURL((u) => !u.pathname.startsWith('/login'));
  }

  /** Log out through the account menu. No logout id was observed (needs an account); fallback: ARIA name. */
  async logout(): Promise<void> {
    await this.qa('burger-menu').click();
    const logout = this.page
      .getByRole('button', { name: /keluar|logout/i })
      .or(this.page.getByRole('link', { name: /keluar|logout/i }))
      .or(this.page.getByText(/^(keluar|logout)$/i))
      .first();
    await logout.waitFor({ state: 'visible' });
    await logout.click();
    // Confirmation dialog, if the site shows one. No data-qa-id; fallback: ARIA role and name.
    const confirm = this.page.getByRole('button', { name: /^(ya|keluar|logout)/i }).last();
    try {
      await confirm.waitFor({ state: 'visible', timeout: CONFIRM_DIALOG_WAIT_MS });
    } catch {
      return; // no confirmation dialog this time
    }
    await confirm.click();
  }

  /** Make the "Masuk" link visible (opens the drawer on mobile) and return it. */
  async revealLoginLink(): Promise<Locator> {
    if (this.profileName === 'mobile') {
      await this.qa('burger-menu').click();
    }
    return this.headerLoginLink;
  }
}
