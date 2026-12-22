import {
  Component,
  computed,
  ElementRef,
  inject,
  linkedSignal,
  signal,
  ChangeDetectionStrategy,
  viewChild,
} from '@angular/core';
import { UsersService } from '../services/users.service';
import { UserType } from '../enums/user-type';
import { TitleCasePipe } from '@angular/common';
import { PaginationComponent } from '../pagination/pagination.component';

type SortKey = 'nick' | 'firstName' | 'lastName' | 'email' | 'type';

@Component({
  selector: 'app-user-list',
  imports: [TitleCasePipe, PaginationComponent],
  templateUrl: './user-list.component.html',
  styleUrls: ['./user-list.component.scss', './user-list-tools.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserListComponent {
  private readonly usersService = inject(UsersService);

  protected readonly skeletonRows = Array.from({ length: 10 }, (_, index) => index);
  protected readonly columns: { key: SortKey; label: string }[] = [
    { key: 'nick', label: 'Username' },
    { key: 'firstName', label: 'First name' },
    { key: 'lastName', label: 'Last name' },
    { key: 'email', label: 'Email' },
    { key: 'type', label: 'Type' },
  ];
  protected readonly userTypes = Object.values(UserType);
  protected readonly users = this.usersService.allUsers;
  protected readonly loaded = this.usersService.loaded;

  protected readonly selectedNick = this.usersService.selectedNick;

  protected readonly query = signal('');
  protected readonly typeFilter = signal('');
  /** No key: the order of the mock API, new users first. */
  protected readonly sort = signal<{ key: SortKey | null; ascending: boolean }>({
    key: null,
    ascending: true,
  });

  protected readonly filtered = computed(() => !!this.query().trim() || !!this.typeFilter());

  protected readonly visibleUsers = computed(() => {
    const words = this.query().toLowerCase().split(/\s+/).filter(Boolean);
    const type = this.typeFilter();
    const { key, ascending } = this.sort();

    const found = this.users().filter(user => {
      const text = `${user.nick} ${user.firstName} ${user.lastName} ${user.email}`.toLowerCase();
      return (!type || user.type === type) && words.every(word => text.includes(word));
    });
    if (!key) return found;

    const direction = ascending ? 1 : -1;
    return found.sort((a, b) => direction * a[key].localeCompare(b[key]));
  });

  protected readonly pageSize = signal(10);
  /** Goes back to the first page when the search, filter, sorting or page size changes. */
  private readonly page = linkedSignal({
    source: () => [this.query(), this.typeFilter(), this.sort(), this.pageSize()],
    computation: () => 1,
  });
  /** Never past the end, for example after the last user of the last page was deleted. */
  protected readonly currentPage = computed(() =>
    Math.min(this.page(), Math.max(1, Math.ceil(this.visibleUsers().length / this.pageSize())))
  );
  protected readonly pageUsers = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.visibleUsers().slice(start, start + this.pageSize());
  });

  private readonly tools = viewChild.required<ElementRef<HTMLElement>>('tools');

  protected readonly UserType = UserType;

  /** First click ascending, second descending, third back to the original order. */
  protected onSort(key: SortKey): void {
    this.sort.update(sort => {
      if (sort.key !== key) return { key, ascending: true };
      return sort.ascending ? { key, ascending: false } : { key: null, ascending: true };
    });
  }

  protected onPage(page: number): void {
    this.page.set(page);
    // The pages are under the list: on a phone the new page would open at its end.
    if (this.tools().nativeElement.getBoundingClientRect().top < 0) {
      this.tools().nativeElement.scrollIntoView();
    }
  }

  protected onReset(): void {
    this.query.set('');
    this.typeFilter.set('');
  }

  protected onSelected(nick: string): void {
    // While saving, the form still needs its user.
    if (this.usersService.saving()) return;
    this.usersService.select(nick);
  }
}
