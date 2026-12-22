import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UserListComponent } from './user-list.component';

describe('UserListComponent (search, filter, sorting)', () => {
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
    expect(el().querySelector('.tools__result')?.textContent?.trim()).toBe('1 of 12 found');

    search('nowak tomasz');
    expect(names()).toEqual(['Nowak']);
  });

  it('filters by type together with the search', () => {
    filter('Administrator');
    expect(names().length).toBe(5);
    search('ma');
    expect(names()).toEqual(['Perry', 'Rossi']);
  });

  it('says when nothing matches and clears the filters', () => {
    filter('Driver');
    search('nobody');
    expect(el().querySelector('.table__empty')?.textContent).toContain('No users match');

    el().querySelector<HTMLButtonElement>('.table__reset')!.click();
    fixture.detectChanges();
    expect(names().length).toBe(12);
    expect(el().querySelector<HTMLSelectElement>('select')!.value).toBe('');
    expect(el().querySelector<HTMLInputElement>('input[type=search]')!.value).toBe('');
  });

  it('sorts by a column: ascending, descending, then the original order', () => {
    const original = names();
    sortBy(2);
    expect(names()).toEqual([...original].sort());
    expect(header(2).getAttribute('aria-sort')).toBe('ascending');

    sortBy(2);
    expect(names()).toEqual([...original].sort().reverse());
    expect(header(2).getAttribute('aria-sort')).toBe('descending');

    sortBy(2);
    expect(names()).toEqual(original);
    expect(header(2).hasAttribute('aria-sort')).toBe(false);

    sortBy(2);
    sortBy(0);
    expect(header(0).getAttribute('aria-sort')).toBe('ascending');
    expect(header(2).hasAttribute('aria-sort')).toBe(false);
  });
});
