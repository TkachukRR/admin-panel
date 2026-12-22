import {
  Component,
  computed,
  inject,
  signal,
  Signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { UsersService } from '../services/users.service';
import { User } from '../interfaces/user';
import { UserType } from '../enums/user-type';
import { NgClass, TitleCasePipe } from '@angular/common';

type SortKey = 'nick' | 'firstName' | 'lastName' | 'email' | 'type';

@Component({
  selector: 'app-user-list',
  imports: [NgClass, TitleCasePipe],
  templateUrl: './user-list.component.html',
  styleUrls: ['./user-list.component.scss', './user-list-tools.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserListComponent {
  private quantitySkeletonElements = 10;
  private _userService = inject(UsersService);

  public skeletonElements = new Array<User>(this.quantitySkeletonElements).fill({} as User);
  public columns: { key: SortKey; label: string }[] = [
    { key: 'nick', label: 'Username' },
    { key: 'firstName', label: 'First name' },
    { key: 'lastName', label: 'Last name' },
    { key: 'email', label: 'Email' },
    { key: 'type', label: 'Type' },
  ];
  public userTypes = [UserType.Administrator, UserType.Driver];
  public users: Signal<User[]> = this._userService.allUsers;
  public loaded = this._userService.loaded;

  public selectedUser = this._userService.selectedName;

  public query = signal('');
  public typeFilter = signal<UserType | ''>('');
  /** No key: the order of the mock API, new users first. */
  public sort = signal<{ key: SortKey | null; ascending: boolean }>({ key: null, ascending: true });

  public filtered = computed(() => !!this.query().trim() || !!this.typeFilter());

  public visibleUsers = computed(() => {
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

  protected readonly UserType = UserType;

  /** First click ascending, second descending, third back to the original order. */
  onSort(key: SortKey): void {
    this.sort.update(sort => {
      if (sort.key !== key) return { key, ascending: true };
      return sort.ascending ? { key, ascending: false } : { key: null, ascending: true };
    });
  }

  onReset(): void {
    this.query.set('');
    this.typeFilter.set('');
  }

  onSelected(userName: string): void {
    // Until the list arrives the rows are skeletons; while saving, the form still needs its user.
    if (!this.loaded() || this._userService.saving()) return;
    this._userService.selectedName.set(userName);
  }
}
