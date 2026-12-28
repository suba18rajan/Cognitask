import { AfterViewInit, Component, ElementRef, input, output, viewChild } from '@angular/core';

/** Uses the native <dialog>, which provides focus trapping and Escape handling. */
@Component({
  selector: 'app-modal',
  templateUrl: './modal.component.html',
  styleUrl: './modal.component.css',
})
export class ModalComponent implements AfterViewInit {
  readonly heading = input.required<string>();
  readonly closed = output<void>();
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  ngAfterViewInit(): void {
    this.dialog().nativeElement.showModal();
  }

  onCancel(event: Event): void {
    event.preventDefault();
    this.closed.emit();
  }
}
