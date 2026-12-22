import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UsersService } from '../services/users.service';
import { UserListComponent } from './user-list.component';

describe('UserListComponent (search, filter, sorting, pages)', () => {
  let fixture: ComponentFixture<UserListComponent>;
  const el = () => fixture.nativeElement as HTMLElement;
  const names = () =>
    [...el().querySelectorAll('.table__row--body')].map(
      row => row.querySelectorAll('td')[2].textContent?.trim() ?? ''
    );
  const search = (text: string) => {
    const input = el().querySelector<HTMLInputElement>('input[type=search]')!;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const filter = (type: string) => {
    const select = el().querySelector<HTMLSelectElement>('select')!;
    select.value = type;
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };
  const range = () => el().querySelector('.pagination__range')?.textContent?.trim();
  const pageButton = (label: string) =>
    el().querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
  const header = (index: number) => el().querySelectorAll('th')[index];
  const sortBy = (index: number) => {
    header(index).querySelector('button')!.click();
    fixture.detectChanges();
  };

  beforeEach(() => {
    vi.useFakeTimers();
    fixture = TestBed.createComponent(UserListComponent);
    fixture.detectChanges();
    vi.advanceTimersByTime(2000);
    fixture.detectChanges();
  });

  afterEach(() => vi.useRealTimers());

  it('finds users by any part of the name, username or email', () => {
    search('  KOVAL ');
    expect(names()).toEqual(['Kovalenko']);
    expect(el().querySelector('.tools__result')?.textContent?.trim()).toBe('1 of 48 found');

    search('nowak tomasz');
    expect(names()).toEqual(['Nowak']);
  });

  it('filters by type together with the search', () => {
    filter('Administrator');
    expect(range()).toBe('1–10 of 13');
    search('mar');
    expect(names()).toEqual(['Rossi', 'Martin', 'Marchenko']);
  });

  it('says when nothing matches and clears the filters', () => {
    filter('Driver');
    search('nobody');
    expect(el().querySelector('.table__empty')?.textContent).toContain('No users match');

    el().querySelector<HTMLButtonElement>('.table__reset')!.click();
    fixture.detectChanges();
    expect(range()).toBe('1–10 of 48');
    expect(el().querySelector<HTMLSelectElement>('select')!.value).toBe('');
    expect(el().querySelector<HTMLInputElement>('input[type=search]')!.value).toBe('');
  });

  it('sorts by a column: ascending, descending, then the original order', () => {
    const original = names();
    const all = TestBed.inject(UsersService)
      .allUsers()
      .map(user => user.lastName);
    sortBy(2);
    expect(names()).toEqual([...all].sort().slice(0, 10));
    expect(header(2).getAttribute('aria-sort')).toBe('ascending');

    sortBy(2);
    expect(names()).toEqual([...all].sort().reverse().slice(0, 10));
    expect(header(2).getAttribute('aria-sort')).toBe('descending');

    sortBy(2);
    expect(names()).toEqual(original);
    expect(header(2).hasAttribute('aria-sort')).toBe(false);

    sortBy(2);
    sortBy(0);
    expect(header(0).getAttribute('aria-sort')).toBe('ascending');
    expect(header(2).hasAttribute('aria-sort')).toBe(false);
  });

  it('splits the list into pages and goes back to the first page on a new search', () => {
    const firstPage = names();
    pageButton('Next page').click();
    fixture.detectChanges();
    expect(range()).toBe('11–20 of 48');
    expect(names().some(name => firstPage.includes(name))).toBe(false);
    expect(pageButton('Page 2').getAttribute('aria-current')).toBe('page');

    pageButton('Page 5').click();
    fixture.detectChanges();
    expect(range()).toBe('41–48 of 48');
    expect(pageButton('Next page').disabled).toBe(true);

    search('a');
    expect(range()).toMatch(/^1–10 of/);
  });

  it('changes the page size and hides the page numbers when one page is enough', () => {
    const select = el().querySelector<HTMLSelectElement>('.pagination__select')!;
    select.value = '50';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(names().length).toBe(48);
    expect(el().querySelector('.pagination__pages')).toBeNull();
  });

  it('shows the last page that is left when the current one disappears', () => {
    pageButton('Page 5').click();
    const users = TestBed.inject(UsersService);
    for (const { nick } of users.allUsers().slice(40)) users.deleteUser(nick).subscribe();
    vi.advanceTimersByTime(1000);
    fixture.detectChanges();
    expect(range()).toBe('31–40 of 40');
  });

  it('scrolls back to the top of the list when it is above the screen', () => {
    const tools = el().querySelector<HTMLElement>('.tools')!;
    tools.scrollIntoView = vi.fn();
    pageButton('Page 2').click();
    expect(tools.scrollIntoView).not.toHaveBeenCalled();

    tools.getBoundingClientRect = () => ({ top: -300 }) as DOMRect;
    pageButton('Page 3').click();
    expect(tools.scrollIntoView).toHaveBeenCalled();
  });
});
