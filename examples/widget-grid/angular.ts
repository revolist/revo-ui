import {
  Component,
  ElementRef,
  TemplateRef,
  afterRenderEffect,
  ContentChild,
  signal,
  ViewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { createWidgetGrid, type WidgetGridBindings } from '@revolist/ui/native';
import '@revolist/ui/styles.css';

type Report = { title: string };
@Component({
  selector: 'report-grid',
  imports: [NgTemplateOutlet],
  template: `<section #host>
    @for (item of layout(); track item.title) {
      @let handles = grid.bindings(item);
      <article [attr.data-rv-widget]="handles.root['data-rv-widget']">
        <ng-container
          [ngTemplateOutlet]="card"
          [ngTemplateOutletContext]="{ $implicit: item, handles }"
        />
      </article>
    }
  </section>`,
})
export class ReportGrid {
  @ViewChild('host') host!: ElementRef<HTMLElement>;
  @ContentChild(TemplateRef) card!: TemplateRef<{
    $implicit: Report;
    handles: WidgetGridBindings;
  }>;
  readonly layout = signal([{ title: 'Income' }, { title: 'Orders' }]);
  readonly grid = createWidgetGrid<Report>((item) => item.title);
  constructor() {
    afterRenderEffect((cleanup) =>
      cleanup(
        this.grid.attach(this.host.nativeElement, {
          layout: this.layout(),
          options: { columns: 8 },
          onLayoutChange: (next) => this.layout.set(next),
        }),
      ),
    );
  }
}
@Component({
  selector: 'app-reports',
  imports: [ReportGrid],
  template: `<report-grid
    ><ng-template let-item let-handles="handles">
      <button [attr.data-rv-move]="handles.move['data-rv-move']">
        {{ item.title }}
      </button>
      <input aria-label="Note" />
      <button [attr.data-rv-resize]="handles.resize['data-rv-resize']">
        Resize
      </button>
    </ng-template></report-grid
  >`,
})
export class Reports {}
