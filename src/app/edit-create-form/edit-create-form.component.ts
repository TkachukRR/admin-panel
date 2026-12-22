import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  linkedSignal,
  output,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { UserType } from '../enums/user-type';
import { User } from '../interfaces/user';
import { UsernameTakenError } from '../services/username-taken.error';
import { UsersService } from '../services/users.service';
import { passwordsMatchValidator } from '../validators/passwords-match.validator';
import {
  errorText,
  NAME_PATTERN,
  NICK_PATTERN,
  passwordValidator,
  UserFormField,
} from './user-form.rules';

/** Creates a user, or edits and deletes the selected one. */
@Component({
  selector: 'app-edit-create-form',
  imports: [ReactiveFormsModule, NgTemplateOutlet],
  templateUrl: './edit-create-form.component.html',
  styleUrls: ['./edit-create-form.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditCreateFormComponent {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly usersService = inject(UsersService);
  private readonly injector = inject(Injector);

  /** Emitted when the request succeeded and the form is no longer needed. */
  public readonly closed = output<void>();

  protected readonly selectedNick = this.usersService.selectedNick;
  protected readonly loading = this.usersService.loadingUser;
  protected readonly saving = this.usersService.saving;
  private readonly selectedUser = this.usersService.selectedUser;

  protected readonly isNew = computed(() => this.selectedNick() === null);
  protected readonly title = computed(() => {
    if (this.isNew()) return 'Create new user';
    const user = this.loading() ? null : this.selectedUser();

    return user ? `${user.firstName} ${user.lastName}` : 'Edit user';
  });
  /** Hidden again for every next user. */
  protected readonly passwordVisible = linkedSignal({
    source: this.selectedUser,
    computation: () => false,
  });
  protected readonly confirmingDelete = linkedSignal({
    source: this.selectedNick,
    computation: () => false,
  });

  protected readonly textFields: { name: UserFormField; label: string }[] = [
    { name: 'nick', label: 'Username' },
    { name: 'firstName', label: 'First name' },
    { name: 'lastName', label: 'Last name' },
    { name: 'email', label: 'Email' },
  ];
  protected readonly passwordFields: { name: UserFormField; label: string }[] = [
    { name: 'password', label: 'Password' },
    { name: 'repeatPassword', label: 'Repeat password' },
  ];
  protected readonly userTypes = Object.values(UserType);
  protected readonly userForm = this.formBuilder.group(
    {
      nick: ['', [Validators.required, Validators.minLength(8), Validators.pattern(NICK_PATTERN)]],
      firstName: ['', [Validators.required, Validators.pattern(NAME_PATTERN)]],
      lastName: ['', [Validators.required, Validators.pattern(NAME_PATTERN)]],
      email: ['', [Validators.required, Validators.email]],
      type: this.formBuilder.control<UserType | ''>('', Validators.required),
      password: ['', [Validators.required, passwordValidator]],
      repeatPassword: ['', Validators.required],
    },
    { validators: passwordsMatchValidator() }
  );

  private readonly deleteButton = viewChild<ElementRef<HTMLButtonElement>>('deleteButton');
  private readonly cancelButton = viewChild<ElementRef<HTMLButtonElement>>('cancelButton');

  constructor() {
    effect(() => {
      // Until the next user arrives the old values stay, blurred.
      if (this.loading()) return;
      const user = this.selectedUser();
      // reset() also clears the errors left from the previous user.
      this.userForm.reset({ ...user, repeatPassword: user?.password });
    });
    // The confirmation replaces the button that had focus, so focus moves to the safe choice.
    effect(() => this.cancelButton()?.nativeElement.focus());
  }

  /** The text under a field, or '' while the field is valid or not visited yet. */
  protected fieldError(name: UserFormField): string {
    const control = this.userForm.controls[name];
    if (!control.touched) return '';
    // The two passwords are compared by the form, the error belongs to the second one.
    const formErrors = name === 'repeatPassword' ? this.userForm.errors : null;

    return errorText(name, { ...formErrors, ...control.errors });
  }

  protected onSubmit(): void {
    const { type, ...fields } = this.userForm.getRawValue();
    if (this.userForm.invalid || !type || this.saving() || this.loading()) return;

    const user: User = { ...fields, type };
    const nick = this.selectedNick();
    this.closeOnSuccess(
      nick === null ? this.usersService.createUser(user) : this.usersService.updateUser(nick, user)
    );
  }

  protected onDelete(): void {
    const nick = this.selectedNick();
    if (nick !== null) this.closeOnSuccess(this.usersService.deleteUser(nick));
  }

  protected onCancelDelete(): void {
    this.confirmingDelete.set(false);
    afterNextRender(() => this.deleteButton()?.nativeElement.focus(), { injector: this.injector });
  }

  /** On an error the form stays open with everything that was typed. */
  private closeOnSuccess(request: Observable<User>): void {
    request.subscribe({
      next: () => this.closed.emit(),
      error: (error: Error) => {
        if (error instanceof UsernameTakenError) {
          this.userForm.controls.nick.setErrors({ taken: true });
        }
      },
    });
  }
}
