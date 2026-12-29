import type { Settings } from './model';

function scriptLiteral(value: unknown) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function toasterSource(
  settings: Settings,
  framework: 'vue' | 'angular',
) {
  const title = scriptLiteral(settings.title);
  const tone = scriptLiteral(settings.tone);
  const show = `toaster.show({ title: ${title}, tone: ${tone}, duration: 0 });`;
  if (framework === 'vue') {
    return `<script setup lang="ts">\nimport { createToaster, Toaster } from '@revolist/ui/vue';\n\nconst toaster = createToaster();\n${show}\n</script>\n\n<template>\n  <Toaster :toaster="toaster" position="inline" />\n</template>`;
  }
  return `import { Component } from '@angular/core';\nimport { Toaster } from '@revolist/ui/angular/toaster';\nimport { createToaster } from '@revolist/ui/toast-store';\n\n@Component({\n  standalone: true,\n  imports: [Toaster],\n  template: '<rv-toaster [toaster]="toaster" position="inline" />',\n})\nexport class ExampleComponent {\n  toaster = createToaster();\n\n  constructor() {\n    const toaster = this.toaster;\n    ${show}\n  }\n}`;
}
