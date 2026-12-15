import { Injectable, OnDestroy, signal } from '@angular/core';

export const UNDO_MS = 3000;

/** Aviso temporário na tela, com ação opcional de desfazer. */
@Injectable({ providedIn: 'root' })
export class ToastStore implements OnDestroy {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private onDismiss: (() => void) | null = null;

  private readonly visibleState = signal(false);
  private readonly messageState = signal('');
  private readonly undoState = signal(false);

  readonly visible = this.visibleState.asReadonly();
  readonly message = this.messageState.asReadonly();
  readonly undo = this.undoState.asReadonly();

  /** Mostra o aviso por `UNDO_MS`. `onDismiss` roda quando o aviso some, por tempo ou por `dismiss`. */
  show(message: string, undo: boolean, onDismiss?: () => void): void {
    this.clearTimer();
    this.onDismiss = onDismiss ?? null;
    this.messageState.set(message);
    this.undoState.set(undo);
    this.visibleState.set(true);
    this.timer = setTimeout(() => this.dismiss(), UNDO_MS);
  }

  dismiss(): void {
    this.clearTimer();
    const callback = this.onDismiss;
    this.onDismiss = null;
    this.visibleState.set(false);
    this.messageState.set('');
    this.undoState.set(false);
    callback?.();
  }

  ngOnDestroy(): void {
    this.clearTimer();
  }

  private clearTimer(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }
}
