import { Injectable, signal } from '@angular/core';
import { MessageType } from '../enums/message-type';
import { Message } from '../interfaces/message';

const HIDE_AFTER_MS = 3000;

/** The one message at the bottom of the page. */
@Injectable({
  providedIn: 'root',
})
export class MessageService {
  private readonly current = signal<Message | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  public readonly message = this.current.asReadonly();

  /** Hides by itself after 3 s. */
  public success(info: string): void {
    this.show({ type: MessageType.success, info });
    this.timer = setTimeout(() => this.current.set(null), HIDE_AFTER_MS);
  }

  /** Stays until the next message or `clearError`. */
  public error(info: string): void {
    this.show({ type: MessageType.error, info });
  }

  public clearError(): void {
    if (this.current()?.type === MessageType.error) this.current.set(null);
  }

  /** Cancels the previous timer, so an older message's timer cannot hide this one early. */
  private show(message: Message): void {
    clearTimeout(this.timer);
    this.current.set(message);
  }
}
