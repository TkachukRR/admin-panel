import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MainPageComponent } from './main-page.component';
import { StorageService } from '../services/storage.service';
import { UsersService } from '../services/users.service';
import { of } from 'rxjs';

describe('MainPageComponent (users table + form)', () => {
  let fixture: ComponentFixture<MainPageComponent>;
  const el = () => fixture.nativeElement as HTMLElement;
  const rows = () => [...el().querySelectorAll('tbody tr')];
  const input = (id: string) => el().querySelector<HTMLInputElement>(`#${id}`)!;
  const message = () => el().querySelector('.message')?.textContent?.trim();
  const error = (name: string) => el().querySelector(`#${name}-error`)?.textContent;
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

  it('shows 10 skeleton rows, then the first page of users with a summary', async () => {
    expect(rows().length).toBe(10);
    expect(el().querySelectorAll('.skeleton').length).toBe(50);
    expect(el().querySelector('.users__count')?.textContent).toBe('Loading…');

    await step(2000);
    expect(rows().length).toBe(10);
    expect([...rows()[0].querySelectorAll('td')].map(cell => cell.textContent?.trim())).toEqual([
      'MPmperry1992',
      'Matthew',
      'Perry',
      'matthew.perry@example.com',
      'Administrator',
    ]);
    expect(el().querySelector('.users__count')?.textContent).toBe(
      '48 total: 13 administrators, 35 drivers'
    );
    expect(message()).toBe('');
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
    expect(el().querySelector('legend')?.textContent?.trim()).toBe('Olena Kovalenko');
    expect(input('nick').value).toBe('okovalenko');

    await type('lastName', 'Перрі');
    button('Save').click();
    await step(1000);

    expect(rows()[1].textContent).toContain('Перрі');
    expect(message()).toBe('Olena Перрі updated');
    expect(el().querySelector('app-edit-create-form')).toBeNull();
    await step(3000);
    expect(message()).toBe('');
  });

  it('creates a user, shows field errors and keeps Create disabled until the form is valid', async () => {
    await step(2000);
    button('Create User').click();
    fixture.detectChanges();
    expect(el().querySelector('legend')?.textContent?.trim()).toBe('Create new user');
    expect(button('Create').disabled).toBe(true);

    await type('nick', 'short!');
    expect(error('nick')).toBe('Use only Latin letters and numbers');
    expect(input('nick').getAttribute('aria-describedby')).toBe('nick-error');
    await type('nick', 'short');
    expect(error('nick')).toBe('Use at least 8 characters');
    await type('firstName', 'R2D2');
    expect(error('firstName')).toBe('Use only Latin or Cyrillic letters');
    await type('email', 'john');
    expect(error('email')).toBe('Enter an email like name@example.com');
    await type('lastName', '');
    expect(error('lastName')).toBe('Enter a last name');
    await type('password', 'abc');
    expect(error('password')).toBe('Add an uppercase letter, a number, a symbol @#$!%*?&');

    await type('nick', 'jdoe12345');
    await type('firstName', 'Їжак');
    await type('lastName', 'Doe');
    await type('email', 'john@mail.com');
    const select = el().querySelector<HTMLSelectElement>('#type')!;
    select.value = select.options[1].value;
    select.dispatchEvent(new Event('change'));
    await type('password', 'Qwerty1!');
    await type('repeatPassword', 'Qwerty1?');
    expect(error('repeatPassword')).toBe('The passwords do not match');
    expect(button('Create').disabled).toBe(true);
    await type('repeatPassword', 'Qwerty1!');
    expect(button('Create').disabled).toBe(false);

    button('Create').click();
    await step(1000);
    expect(TestBed.inject(UsersService).allUsers().length).toBe(49);
    expect(rows()[0].textContent).toContain('jdoe12345');
    expect(message()).toBe('Їжак Doe created');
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
    expect(TestBed.inject(UsersService).allUsers().length).toBe(47);
    expect(el().textContent).not.toContain('mperry1992 ');
    expect(message()).toBe('Matthew Perry deleted');
  });

  it('keeps the form open with the typed data when the username is taken', async () => {
    await step(2000);
    (rows()[2] as HTMLElement).click();
    await step(1000);
    await type('lastName', 'Changed');
    await type('nick', 'mperry1992');
    button('Save').click();
    await step(0);

    expect(el().querySelector('.message__text--error')).not.toBeNull();
    expect(message()).toBe('Username mperry1992 is already taken');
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
    expect(message()).toBe('Tomasz Changed updated');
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
    expect(message()).toBe('');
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
    expect(rows().length).toBe(10);
  });

  it('shows an empty state, not skeletons, when there are no users', async () => {
    TestBed.resetTestingModule();
    vi.spyOn(TestBed.inject(StorageService), 'getAll').mockReturnValue(of([]));
    fixture = TestBed.createComponent(MainPageComponent);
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
