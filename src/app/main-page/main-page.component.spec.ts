import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MainPageComponent } from './main-page.component';
import { UsersService } from '../services/users.service';

describe('MainPageComponent (users table + form)', () => {
  let fixture: ComponentFixture<MainPageComponent>;
  const el = () => fixture.nativeElement as HTMLElement;
  const rows = () => [...el().querySelectorAll('tbody tr')];
  const input = (id: string) => el().querySelector<HTMLInputElement>(`#${id}`)!;
  const button = (text: string) =>
    [...el().querySelectorAll<HTMLButtonElement>('button')].find(
      b => b.textContent?.trim() === text
    )!;
  const type = async (id: string, value: string) => {
    input(id).value = value;
    input(id).dispatchEvent(new Event('input'));
    input(id).dispatchEvent(new Event('blur'));
    fixture.detectChanges();
  };
  const step = async (ms: number) => {
    vi.advanceTimersByTime(ms);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    vi.useFakeTimers();
    fixture = TestBed.createComponent(MainPageComponent);
    fixture.detectChanges();
  });

  afterEach(() => vi.useRealTimers());

  it('shows 10 skeleton rows, then 12 users and a message that hides after 3 s', async () => {
    expect(rows().length).toBe(10);
    expect(el().querySelectorAll('.skeleton').length).toBe(50);

    await step(2000);
    expect(rows().length).toBe(12);
    expect(rows()[0].textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'mperry1992 Matthew Perry matthew@mail.com Administrator'
    );
    expect(el().querySelector('.message')?.textContent?.trim()).toBe('All users loaded');

    await step(3000);
    expect(el().querySelector('.message')).toBeNull();
  });

  it('lets keyboard users focus a row and open it with Enter or Space', async () => {
    expect(rows()[0].getAttribute('tabindex')).toBeNull();
    await step(2000);
    const [first, second] = rows() as HTMLElement[];
    expect(first.getAttribute('tabindex')).toBe('0');

    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    fixture.detectChanges();
    expect(first.classList).toContain('table__row--selected');

    const space = new KeyboardEvent('keydown', { key: ' ', cancelable: true });
    second.dispatchEvent(space);
    fixture.detectChanges();
    expect(space.defaultPrevented).toBe(true);
    expect(second.classList).toContain('table__row--selected');
  });

  it('opens a user in the form, highlights the row and saves an edit', async () => {
    await step(2000);
    (rows()[1] as HTMLElement).click();
    fixture.detectChanges();
    expect(rows()[1].classList).toContain('table__row--selected');
    expect(el().querySelector('legend')?.textContent?.trim()).toBe('Edit user');

    await step(1000);
    expect(el().querySelector('legend')?.textContent?.trim()).toBe('Matthew Perry');
    expect(input('nick').value).toBe('mperry1993');

    await type('lastName', 'Перрі');
    button('Save').click();
    await step(1000);

    expect(rows()[1].textContent).toContain('Перрі');
    expect(el().querySelector('.message')?.textContent?.trim()).toBe('User info updated');
    expect(el().querySelector('app-edit-create-form')).toBeNull();
  });

  it('creates a user, shows field errors and keeps Create disabled until the form is valid', async () => {
    await step(2000);
    button('Create User').click();
    fixture.detectChanges();
    expect(el().querySelector('legend')?.textContent?.trim()).toBe('Create new user');
    expect(button('Create').disabled).toBe(true);

    await type('nick', 'short!');
    expect(el().querySelector('.field__error')?.textContent?.replace(/\s+/g, ' ')).toContain(
      'only a-zA-Z0-9 minlength 8'
    );
    await type('password', 'abc');
    const errors = [...el().querySelectorAll('.field__error')].map(e =>
      e.textContent?.replace(/\s+/g, ' ')
    );
    expect(errors.some(e => e?.includes('one uppercase letter one number one symbol'))).toBe(true);
    expect(errors.some(e => e?.includes('one lower letter'))).toBe(false);

    await type('nick', 'jdoe12345');
    await type('firstName', 'Їжак');
    await type('lastName', 'Doe');
    await type('email', 'john@mail.com');
    const select = el().querySelector<HTMLSelectElement>('#type')!;
    select.value = select.options[1].value;
    select.dispatchEvent(new Event('change'));
    await type('password', 'Qwerty1!');
    await type('repeatPassword', 'Qwerty1?');
    expect(button('Create').disabled).toBe(true);
    await type('repeatPassword', 'Qwerty1!');
    expect(button('Create').disabled).toBe(false);

    button('Create').click();
    await step(1000);
    expect(rows().length).toBe(13);
    expect(rows()[0].textContent).toContain('jdoe12345');
    expect(el().querySelector('.message')?.textContent?.trim()).toBe('Created new user');
  });

  it('deletes the selected user even if its username was edited', async () => {
    await step(2000);
    (rows()[0] as HTMLElement).click();
    await step(1000);
    await type('nick', 'renamed12345');

    button('Delete').click();
    await step(0);
    button('Yes, delete').click();
    await step(1000);
    expect(rows().length).toBe(11);
    expect(el().textContent).not.toContain('mperry1992 ');
    expect(el().querySelector('.message')?.textContent?.trim()).toBe('User deleted');
  });

  it('keeps the form open with the typed data when the username is taken', async () => {
    await step(2000);
    (rows()[2] as HTMLElement).click();
    await step(1000);
    await type('lastName', 'Changed');
    await type('nick', 'mperry1992');
    button('Save').click();
    await step(0);

    const message = el().querySelector('.message div');
    expect(message?.classList).toContain('message--error');
    expect(message?.textContent?.trim()).toBe('Username mperry1992 is already taken');
    expect(el().querySelector('.field__error')?.textContent).toContain('already taken');
    expect(input('lastName').value).toBe('Changed');
    expect(button('Save').disabled).toBe(true);

    await type('nick', 'mperry1777');
    button('Save').click();
    await step(0);
    expect(button('Saving…').disabled).toBe(true);
    // Another row cannot be opened while the request is running.
    (rows()[5] as HTMLElement).click();
    await step(1000);
    expect(el().querySelector('app-edit-create-form')).toBeNull();
    expect(rows()[2].textContent).toContain('mperry1777');
    expect(el().querySelector('.message')?.textContent?.trim()).toBe('User info updated');
  });

  it('closing the form hides its error message', async () => {
    await step(2000);
    (rows()[2] as HTMLElement).click();
    await step(1000);
    await type('nick', 'mperry1992');
    button('Save').click();
    await step(0);
    el().querySelector<HTMLButtonElement>('.user-form__btn--close')!.click();
    await step(0);
    expect(el().querySelector('.message')).toBeNull();
  });

  it('moves focus into the form and returns it to the row; Escape closes the form', async () => {
    document.body.append(el());
    await step(2000);
    const row = rows()[3] as HTMLElement;
    row.focus();
    row.click();
    await step(0);
    const panel = el().querySelector<HTMLElement>('.user-form')!;
    expect(document.activeElement).toBe(panel);

    panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await step(0);
    expect(el().querySelector('.user-form')).toBeNull();
    expect(document.activeElement).toBe(row);

    // A deleted row cannot take focus back.
    row.click();
    await step(1000);
    button('Delete').click();
    await step(0);
    button('Yes, delete').click();
    await step(1000);
    expect(document.activeElement).toBe(button('Create User'));
  });

  it('asks before deleting and lets the user cancel', async () => {
    document.body.append(el());
    await step(2000);
    (rows()[0] as HTMLElement).click();
    await step(1000);
    button('Delete').click();
    await step(0);
    expect(el().querySelector('.form__confirm')?.textContent).toContain('Delete mperry1992?');
    expect(document.activeElement).toBe(button('Cancel'));

    button('Cancel').click();
    await step(0);
    expect(el().querySelector('.form__confirm')).toBeNull();
    expect(document.activeElement).toBe(button('Delete'));
    expect(rows().length).toBe(12);
  });

  it('shows an empty state, not skeletons, when there are no users', async () => {
    await step(2000);
    TestBed.inject(UsersService).allUsers.set([]);
    fixture.detectChanges();
    expect(el().querySelector('.skeleton')).toBeNull();
    expect(el().querySelector('.table__empty')?.textContent).toContain('No users yet');
  });

  it('hides passwords until the user asks to show them', async () => {
    await step(2000);
    button('Create User').click();
    await step(0);
    expect(input('password').type).toBe('password');
    button('Show passwords').click();
    await step(0);
    expect(input('password').type).toBe('text');
    expect(input('repeatPassword').type).toBe('text');
  });

  it('clears the errors of the previous user when another form is opened', async () => {
    await step(2000);
    (rows()[0] as HTMLElement).click();
    await step(1000);
    await type('nick', '');
    expect(el().querySelector('.field__error')).not.toBeNull();
    button('Create User').click();
    await step(0);
    expect(el().querySelector('.field__error')).toBeNull();
    expect(input('firstName').value).toBe('');

    await type('firstName', 'Anna');
    button('Create User').click();
    await step(0);
    expect(input('firstName').value).toBe('Anna');
  });

  it('the close button hides the form and clears the selection', async () => {
    await step(2000);
    (rows()[0] as HTMLElement).click();
    await step(1000);

    el().querySelector<HTMLButtonElement>('.user-form__btn--close')!.click();
    fixture.detectChanges();
    expect(el().querySelector('app-edit-create-form')).toBeNull();
    expect(el().querySelector('.table__row--selected')).toBeNull();
  });
});
