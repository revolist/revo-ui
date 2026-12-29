import {
  defineComponent,
  h,
  shallowRef,
  watchPostEffect,
  type SlotsType,
  type VNodeChild,
} from 'vue';
import { createWidgetGrid, type WidgetGridBindings } from '@revolist/ui/native';
import '@revolist/ui/styles.css';

type Report = { title: string };
type Scope = WidgetGridBindings & { item: Report };
export const ReportGrid = defineComponent({
  slots: Object as SlotsType<{ default: (scope: Scope) => VNodeChild }>,
  setup(_, { slots }) {
    const host = shallowRef<HTMLElement>();
    const layout = shallowRef([{ title: 'Income' }, { title: 'Orders' }]);
    const grid = createWidgetGrid<Report>((item) => item.title);
    watchPostEffect((cleanup) => {
      if (host.value) {
        cleanup(
          grid.attach(host.value, {
            layout: layout.value,
            options: { columns: 8 },
            onLayoutChange: (next) => (layout.value = next),
          }),
        );
      }
    });
    return () =>
      h(
        'section',
        { ref: host },
        layout.value.map((item) => {
          const handles = grid.bindings(item);
          return h('article', { key: item.title, ...handles.root }, [
            slots.default({ item, ...handles }),
          ]);
        }),
      );
  },
});
// In a Vue template use <ReportGrid v-slot="{ item, move, resize }">.
export const Reports = defineComponent({
  setup: () => () =>
    h(ReportGrid, null, {
      default: ({ item, move, resize }: Scope) => [
        h('button', move, item.title),
        h('input', { 'aria-label': 'Note' }),
        h('button', resize, 'Resize'),
      ],
    }),
});
