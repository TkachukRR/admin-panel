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
import { MessageService } from '../services/message.service';
import { UsersService } from '../services/users.service';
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
  private readonly usersService = inject(UsersService);
  private readonly messageService = inject(MessageService);
  private readonly injector = inject(Injector);

  protected readonly message = this.messageService.message;
  protected readonly saving = this.usersService.saving;
  private readonly selectedNick = this.usersService.selectedNick;

  protected readonly summary = computed(() => {
    if (!this.usersService.loaded()) return 'Loading…';
    const users = this.usersService.allUsers();
    const admins = users.filter(user => user.type === UserType.Administrator).length;
    return `${users.length} total: ${admins} administrators, ${users.length - admins} drivers`;
  });

  private readonly creating = signal(false);
  protected readonly formOpen = computed(() => this.creating() || this.selectedNick() !== null);

  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly createButton = viewChild.required<ElementRef<HTMLElement>>('createButton');
  /** What had focus when the form opened: a table row or "Create User". */
  private opener: Element | null = null;

  constructor() {
    // On a phone the form covers the page, so focus moves into it when it opens.
    effect(() => {
      const panel = this.panel()?.nativeElement;
      if (!panel) return;
      this.opener = document.activeElement;
      panel.focus({ preventScroll: true });
    });
  }

  protected onCreateUser(): void {
    // Already creating: keep what is typed.
    if (this.creating() && this.selectedNick() === null) return;

    this.messageService.clearError();
    this.usersService.clearSelection();
    this.creating.set(true);
  }

  protected onClose(): void {
    this.messageService.clearError();
    this.usersService.clearSelection();
    this.creating.set(false);
    afterNextRender(() => this.returnFocus(), { injector: this.injector });
  }

  protected onEscape(): void {
    if (!this.saving()) this.onClose();
  }

  /** The row may be gone after a save or a delete; then "Create User" gets focus. */
  private returnFocus(): void {
    const row = this.opener instanceof HTMLTableRowElement && this.opener.isConnected;
    const target = row ? (this.opener as HTMLElement) : this.createButton().nativeElement;
    target.focus({ preventScroll: true });
    this.opener = null;
  }

  protected readonly MessageType = MessageType;
}
