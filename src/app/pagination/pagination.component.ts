import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';

/** Page numbers, "previous / next" and the page size. The parent slices the list. */
@Component({
  selector: 'app-pagination',
  templateUrl: './pagination.component.html',
  styleUrls: ['./pagination.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginationComponent {
  public total = input.required<number>();
  public page = input.required<number>();
  public pageSize = model.required<number>();
  public pageChange = output<number>();

  public pageSizes = [10, 25, 50];

  public pageCount = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  public pages = computed(() => Array.from({ length: this.pageCount() }, (_, index) => index + 1));
  public range = computed(() => {
    const first = (this.page() - 1) * this.pageSize() + 1;
    return `${first}–${Math.min(first + this.pageSize() - 1, this.total())} of ${this.total()}`;
  });
}
