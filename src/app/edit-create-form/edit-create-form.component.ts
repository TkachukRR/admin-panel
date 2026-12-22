import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { FormState } from '../enums/form-state';
import { UserType } from '../enums/user-type';
import { UsersService } from '../services/users.service';
import { toObservable } from '@angular/core/rxjs-interop';
import { User } from '../interfaces/user';
import { passwordsMatchValidator } from '../validators/passwords-match.validator';
import { NgTemplateOutlet } from '@angular/common';
import { Observable } from 'rxjs';
import { UsernameTakenError } from '../services/username-taken.error';

/** Password rules with the hint shown when a rule is not met. */
export const PASSWORD_RULES: { test: RegExp; hint: string }[] = [
  { test: /[A-Z]/, hint: 'an uppercase letter' },
  { test: /[a-z]/, hint: 'a lowercase letter' },
  { test: /\d/, hint: 'a number' },
  { test: /[@#$!%*?&]/, hint: 'a symbol @#$!%*?&' },
];
const PASSWORD_CHARACTERS = /^[A-Za-z\d@#$!%*?&]*$/;

export function passwordError(password: string): string {
  if (!PASSWORD_CHARACTERS.test(password)) {
    return 'Use only Latin letters, numbers and @#$!%*?&';
  }
  const missing = PASSWORD_RULES.filter(rule => !rule.test.test(password)).map(rule => rule.hint);
  return missing.length ? `Add ${missing.join(', ')}` : '';
}

const REQUIRED: Record<string, string> = {
  nick: 'Enter a username',
  firstName: 'Enter a first name',
  lastName: 'Enter a last name',
  email: 'Enter an email',
  type: 'Choose a type',
  password: 'Enter a password',
  repeatPassword: 'Repeat the password',
};

/** Latin and Cyrillic letters, including Ukrainian і, ї, є, ґ and Russian ё. */
export const NAME_PATTERN = /^[a-zA-Zа-яА-ЯіїєґІЇЄҐёЁ]+$/;

@Component({
  selector: 'app-edit-create-form',
  imports: [ReactiveFormsModule, NgTemplateOutlet],
  templateUrl: './edit-create-form.component.html',
  styleUrls: ['./edit-create-form.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditCreateFormComponent {
  private _fb = inject(FormBuilder);
  private _us = inject(UsersService);
  private _injector = inject(Injector);

  /** Emitted when the request succeeded and the form is no longer needed. */
  public closed = output<void>();

  private userSelected = this._us.userSelected;
  private selectedName = this._us.selectedName;

  public formState = signal<FormState | null>(null);
  public loading = this._us.loadingUserInfo;
  public saving = this._us.saving;
  public passwordVisible = signal(false);
  public confirmingDelete = signal(false);

  private deleteButton = viewChild<ElementRef<HTMLButtonElement>>('deleteButton');
  private cancelButton = viewChild<ElementRef<HTMLButtonElement>>('cancelButton');
  // The confirmation replaces the button that had focus, so focus moves to the safe choice.
  private _focusCancel = effect(() => this.cancelButton()?.nativeElement.focus());

  public formTitle = computed(() => {
    switch (this.formState()) {
      case FormState.create:
        return 'Create new user';

      case FormState.edit:
        return this.loading()
          ? 'Edit user'
          : this.userSelected().firstName + ' ' + this.userSelected().lastName;

      default:
        return '';
    }
  });

  public textFields = [
    { name: 'nick', label: 'Username' },
    { name: 'firstName', label: 'First name' },
    { name: 'lastName', label: 'Last name' },
    { name: 'email', label: 'Email' },
  ];
  public passwordFields = [
    { name: 'password', label: 'Password' },
    { name: 'repeatPassword', label: 'Repeat password' },
  ];
  public userTypes: UserType[] = [UserType.Administrator, UserType.Driver];
  public userForm: FormGroup = this._fb.group(
    {
      nick: [
        '',
        [Validators.required, Validators.minLength(8), Validators.pattern(/^[a-zA-Z0-9]+$/)],
      ],
      firstName: ['', [Validators.required, Validators.pattern(NAME_PATTERN)]],
      lastName: ['', [Validators.required, Validators.pattern(NAME_PATTERN)]],
      email: ['', [Validators.required, Validators.email]],
      type: ['', Validators.required],
      password: [
        '',
        [
          Validators.required,
          Validators.pattern(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@#$!%*?&])[A-Za-z\d@#$!%*?&]+$/),
        ],
      ],
      repeatPassword: ['', Validators.required],
    },
    { validators: passwordsMatchValidator() }
  );

  selectedUser$ = toObservable(this.userSelected).subscribe((user: User) => {
    // reset() also clears the errors left from the previous user.
    this.userForm.reset({ ...user, type: user.type ?? '', repeatPassword: user.password });
    this.passwordVisible.set(false);
  });

  selectedName$ = toObservable(this.selectedName).subscribe(name => {
    this.confirmingDelete.set(false);
    if (name === '') this.formState.set(FormState.create);
    else this.formState.set(FormState.edit);
  });

  /** The text under a field, or '' while the field is valid or not visited yet. */
  public fieldError(name: string): string {
    const control = this.userForm.get(name);
    if (!control?.touched) return '';
    if (control.hasError('required')) return REQUIRED[name];

    switch (name) {
      case 'nick':
        if (control.hasError('taken')) return 'This username is already taken';
        if (control.hasError('pattern')) return 'Use only Latin letters and numbers';
        return control.hasError('minlength') ? 'Use at least 8 characters' : '';
      case 'firstName':
      case 'lastName':
        return control.hasError('pattern') ? 'Use only Latin or Cyrillic letters' : '';
      case 'email':
        return control.hasError('email') ? 'Enter an email like name@example.com' : '';
      case 'password':
        return passwordError(control.value);
      case 'repeatPassword':
        return control.value !== this.userForm.get('password')?.value
          ? 'The passwords do not match'
          : '';
      default:
        return '';
    }
  }

  public onSubmit() {
    if (this.userForm.invalid || this.saving() || this.loading()) return;

    switch (this.formState()) {
      case FormState.create:
        this.onCreate();
        break;

      case FormState.edit:
        this.onSave();
        break;
    }
  }

  public onCreate() {
    this.closeOnSuccess(this._us.createUser(this.userForm.value));
  }

  public onCancelDelete() {
    this.confirmingDelete.set(false);
    afterNextRender(() => this.deleteButton()?.nativeElement.focus(), {
      injector: this._injector,
    });
  }

  public onDelete() {
    this.closeOnSuccess(this._us.deleteUser(this.selectedName()));
  }

  public onSave() {
    this.closeOnSuccess(this._us.updateUser(this.selectedName(), this.userForm.value));
  }

  /** On an error the form stays open with everything that was typed. */
  private closeOnSuccess(request: Observable<User>) {
    request.subscribe({
      next: () => this.closed.emit(),
      error: (error: Error) => {
        if (error instanceof UsernameTakenError) {
          this.userForm.get('nick')?.setErrors({ taken: true });
        }
      },
    });
  }

  protected readonly FormState = FormState;
}
