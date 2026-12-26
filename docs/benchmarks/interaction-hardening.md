# Revo UI interaction benchmarks

Compare two production builds with the same Node, browser, viewport and
machine. The runner bundles only the public package entry points used by each
fixture. It alternates the order of the two artifacts across seven measured
samples. Each sample has a fresh browser page and two warm-ups.

Run `pnpm pack:public` on each revision with Node 24 and the locked pnpm
dependencies. From the candidate checkout run:

```sh
pnpm exec playwright install chromium
node scripts/interaction-benchmark.mjs ../revo-ui-baseline/dist ./dist > interaction-results.json
```

The measured interval includes synchronous DOM work and awaited command
completion for the listed operations. The JSON includes sample times in
milliseconds, median, nearest-rank P95, worst sample and operation counts.
With seven samples P95 is the worst sample. Raise `REVO_UI_BENCH_SAMPLES` for a
more detailed tail comparison on a dedicated machine. Use one sample only to
check that the fixture runs.

The scenarios mount 100 native Dropdowns and 1,000 lightweight roving-focus
widgets. They also cover roving navigation, 10,000 logical options, typeahead,
focus recovery, 500 anchored popovers, nested scroll repositioning, drag and
resize event sequences, and agent discovery and execution with 100 and 1,000
registrations. The discrete browser samples measure work through the actual
DOM and controllers. They use synthetic keyboard and pointer events to keep
the workload fixed. Run the Playwright interaction suites for physical input
behavior.

Each sample checks for DOM nodes left after teardown and reruns the scenarios
with document, window and ResizeObserver registration counters. The
instrumented rerun is outside the reported timings. The counters cover
explicit registrations within the fixture. They do not measure retained heap,
browser accessibility tree traversal, actual frame presentation or
end-to-end application responsiveness. The bundle table records minified JS
and gzip sizes plus the existing CSS size report.
