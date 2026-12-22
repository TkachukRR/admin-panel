import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { UsersService } from '../services/users.service';
import { User } from '../interfaces/user';
import { MessageType } from '../enums/message-type';
import { UserType } from '../enums/user-type';
import { UserListComponent } from '../user-list/user-list.component';
import { EditCreateFormComponent } from '../edit-create-form/edit-create-form.component';

@Component({
  selector: 'app-main-page',
  imports: [UserListComponent, EditCreateFormComponent],
  templateUrl: './main-page.component.html',
  styleUrls: ['./main-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MainPageComponent {
  public _userService = inject(UsersService);
  private selectedUser = this._userService.userSelected;
  public selectedUserName = this._userService.selectedName;
  public message = this._userService.message;

  public saving = this._userService.saving;

  public summary = computed(() => {
    if (!this._userService.loaded()) return 'Loading…';
    const users = this._userService.allUsers();
    const admins = users.filter(user => user.type === UserType.Administrator).length;
    return `${users.length} total: ${admins} administrators, ${users.length - admins} drivers`;
  });

  public formVisible = signal(false);
  public formOpen = computed(() => this.formVisible() || !!this.selectedUserName());

  private _injector = inject(Injector);
  private panel = viewChild<ElementRef<HTMLElement>>('panel');
  private createButton = viewChild.required<ElementRef<HTMLElement>>('createButton');
  /** What had focus when the form opened: a table row or "Create User". */
  private opener: Element | null = null;

  // On a phone the form covers the page, so focus moves into it when it opens.
  private _focusPanel = effect(() => {
    const panel = this.panel()?.nativeElement;
    if (!panel) return;
    this.opener = document.activeElement;
    panel.focus({ preventScroll: true });
  });

  public onCreateUser() {
    // Already creating: keep what is typed.
    if (this.formVisible() && !this.selectedUserName()) return;

    this._userService.clearError();
    this.selectedUserName.set('');
    this.selectedUser.set({} as User);
    this.formVisible.set(true);
  }

  public onClose() {
    this._userService.clearError();
    this.selectedUserName.set('');
    this.selectedUser.set({} as User);
    this.formVisible.set(false);
    afterNextRender(() => this.returnFocus(), { injector: this._injector });
  }

  public onEscape() {
    if (!this.saving()) this.onClose();
  }

  /** The row may be gone after a save or a delete; then "Create User" gets focus. */
  private returnFocus() {
    const row = this.opener instanceof HTMLTableRowElement && this.opener.isConnected;
    const target = row ? (this.opener as HTMLElement) : this.createButton().nativeElement;
    target.focus({ preventScroll: true });
    this.opener = null;
  }

  protected readonly MessageType = MessageType;
}
