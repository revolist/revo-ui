import '@angular/compiler';
import {bootstrapApplication} from '@angular/platform-browser';
import {createRoot} from 'react-dom/client';
import {createElement} from 'react';
import {createApp} from 'vue';
import {mount} from 'svelte';
import {Reports as ReactReports} from '../../../../examples/widget-grid/react';
import {Reports as VueReports} from '../../../../examples/widget-grid/vue';
import {Reports as AngularReports} from '../../../../examples/widget-grid/angular';
import SvelteReports from '../../../../examples/widget-grid/Reports.svelte';

createRoot(document.querySelector('#react')!).render(createElement(ReactReports));
createApp(VueReports).mount('#vue');
mount(SvelteReports,{target:document.querySelector('#svelte')!});
void bootstrapApplication(AngularReports);
