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
more detailed tail comparison on a dedicated machine. Set
`REVO_UI_BENCH_SCENARIOS` to a comma-separated list of scenario names to isolate
short profiles from neighboring workloads. Use one sample to check that the
fixture runs.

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
explicit registrations within the fixture. Retained heap, browser accessibility
tree traversal, frame presentation and end-to-end application responsiveness
need their own measurements. The bundle table records minified JS and gzip sizes
plus the existing CSS size report.

## Local comparison

The baseline was `3defa3b`. The timing run used candidate `684351a`, Node
24.22.1, Chromium 147.0.7727.15 and an Apple M1 Pro. The durations below are
milliseconds for the full operation batch. Bundle sizes use the final runtime
revision `9bfed14`. Its follow-up editor outside-press guard belongs to a
separate controller from the PopoverController exercised here.

| Scenario                                    | Baseline median | Candidate median | Baseline P95 | Candidate P95 |
| ------------------------------------------- | --------------: | ---------------: | -----------: | ------------: |
| 100 Dropdown mounts and disposals           |             4.4 |              4.2 |          4.7 |           4.5 |
| 1,000 lightweight mounts and disposals      |             1.8 |              1.8 |          2.4 |           1.9 |
| 1,000 roving moves across 100 DOM items     |            66.0 |             52.2 |         72.0 |          64.8 |
| 1,000 roving moves across 1,000 DOM items   |           478.9 |            371.3 |        500.2 |         375.1 |
| Navigation across 10,000 logical options    |             0.6 |              0.5 |          0.9 |           0.6 |
| 100 typeahead searches across 1,000 items   |             3.6 |              2.1 |          3.7 |           2.2 |
| 1,000 already-focused target calls          |             0.5 |              0.3 |          0.5 |           0.4 |
| 500 deferred focus requests                 |            12.1 |             13.9 |         14.2 |          15.8 |
| 500 sequential popup cycles                 |            21.7 |             22.1 |         27.3 |          27.0 |
| 50 nested popovers with repositioning       |             6.1 |              6.0 |          9.1 |           6.7 |
| 1,000 synthetic drag movements              |             1.9 |              2.8 |          2.0 |           4.6 |
| 1,000 synthetic resize movements            |             2.4 |              2.6 |          2.5 |           2.8 |
| Agent discovery and actions, 100 controls   |             2.7 |              4.5 |          3.4 |           5.1 |
| Agent discovery and actions, 1,000 controls |            23.4 |             23.6 |         27.3 |          27.1 |

The resource audit found zero residual document listeners, window listeners
or ResizeObserver registrations in either run. The already-focused fixture
reduced actual DOM focus calls from 1,000 to zero. A unit test records
two tab-index mutations for a key move in a ten-item toolbar. The baseline
wrote all ten attributes.

A second run isolated the short profiles that crossed the investigation
thresholds and used 13 fresh pages per artifact.

| Scenario                                  | Baseline median | Candidate median | Baseline P95 | Candidate P95 |
| ----------------------------------------- | --------------: | ---------------: | -----------: | ------------: |
| 500 deferred focus requests               |            12.1 |             13.4 |         12.3 |          13.9 |
| 1,000 synthetic drag movements            |             1.9 |              1.8 |          2.0 |           1.9 |
| 1,000 synthetic resize movements          |             2.3 |              2.3 |          2.4 |           2.4 |
| Agent discovery and actions, 100 controls |             2.9 |              3.0 |          3.3 |           3.2 |

The isolated run reproduced the deferred-focus cost at about 2.6 µs per
request. The candidate tracks the latest binding for reused nodes and checks
focus ownership before completing a retry. The drag, resize and 100-control
agent differences from the combined run fell below the investigation
thresholds in isolation. The typeahead implementation was unchanged.

| Entry                   | Baseline minified B | Candidate minified B | Baseline gzip B | Candidate gzip B |
| ----------------------- | ------------------: | -------------------: | --------------: | ---------------: |
| Main and native catalog |             291,286 |              291,861 |          96,152 |           96,348 |
| Full React catalog      |             863,719 |              864,044 |         217,093 |          217,261 |
| Standalone SVG button   |              18,545 |               18,545 |           7,560 |            7,560 |
| Native Dropdown         |              91,173 |               91,204 |          31,923 |           31,929 |
| Behaviors               |              20,258 |               21,645 |           7,326 |            7,776 |
| Testing                 |               2,158 |                2,980 |             981 |            1,273 |
| Agent                   |               2,310 |                2,336 |           1,082 |            1,090 |

The main and full React gzip changes were +0.20% and +0.08%. The optional
behaviors and testing entries added 450 and 292 gzip bytes for the focus,
dismissal and DOM-check changes. The single-button bundle matched the baseline.
