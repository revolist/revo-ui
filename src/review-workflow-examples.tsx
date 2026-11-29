import { h } from 'preact';
import { useState } from 'preact/hooks';
import { Button, CollapsibleSection, Stepper, Tree } from '@revolist/ui/preact';
import { Example } from './catalog';
import './nested-stepper-example.css';

const areas = [
  {
    id: 'identity',
    label: 'Identity',
    checks: ['Authentication', 'Access', 'Sessions'],
  },
  { id: 'data', label: 'Data', checks: ['Encryption', 'Retention', 'Backups'] },
  {
    id: 'network',
    label: 'Network',
    checks: ['Ingress', 'Isolation', 'Monitoring'],
  },
  {
    id: 'operations',
    label: 'Operations',
    checks: ['Logging', 'Recovery', 'Change control'],
  },
];
const nodes = areas.map((area, areaIndex) => ({
  id: area.id,
  label: area.label,
  children: area.checks.map((check, stepIndex) => ({
    id: `${area.id}-${stepIndex}`,
    label: check,
    children: Array.from(
      { length: areaIndex * 3 + stepIndex < 5 ? 3 : 2 },
      (_, item) => ({
        id: `${area.id}-${stepIndex}-${item}`,
        label: `${check}: ${['Policy', 'Evidence', 'Approval'][item]}`,
      }),
    ),
  })),
}));
const checks = nodes.flatMap((area, areaIndex) =>
  area.children.flatMap((step) =>
    step.children.map((item) => ({
      ...item,
      areaId: area.id,
      stepId: step.id,
      areaIndex,
    })),
  ),
);

function SecurityReview() {
  const [index, setIndex] = useState(0);
  const current = checks[index];
  const [expanded, setExpanded] = useState([current.areaId, current.stepId]);
  const move = (next: number) => {
    setIndex(next);
    setExpanded([checks[next].areaId, checks[next].stepId]);
  };
  return (
    <div class="nested-workflow-example review-workflow-example">
      <div class="review-workflow-example__content">
        <Stepper
          label="Security review areas"
          step={current.areaIndex}
          steps={areas.map(({ id, label }) => ({ id, label }))}
        />
        <Tree
          label="Security review checks"
          nodes={nodes}
          value={current.id}
          expanded={expanded}
          onExpandedChange={setExpanded}
          onValueChange={(id) => {
            const next = checks.findIndex((check) => check.id === id);
            if (next >= 0) move(next);
          }}
        />
      </div>
      <p class="nested-workflow-example__status" aria-live="polite">
        Check {index + 1} of {checks.length}
        <span class="rv-visually-hidden">: {current.label}</span>
      </p>
      <div class="nested-workflow-example__actions">
        <Button disabled={index === 0} onClick={() => move(index - 1)}>
          Previous check
        </Button>
        <Button
          variant="primary"
          disabled={index === checks.length - 1}
          onClick={() => move(index + 1)}
        >
          Next check
        </Button>
      </div>
    </div>
  );
}

export function ReviewWorkflowExamples() {
  return (
    <>
      <Example title="Security review checklist">
        <SecurityReview />
      </Example>
      <Example title="Purchase order checks">
        <Stepper
          label="Purchase orders"
          layout="accordion"
          defaultStep={1}
          steps={Array.from({ length: 6 }, (_, index) => ({
            id: `order-${index + 1}`,
            label: `Purchase order ${index + 1}`,
            status:
              index === 0 ? 'Passed' : index === 1 ? '1 issue' : 'Pending',
            content: (
              <div>
                <ul class="purchase-order-checks">
                  <li>Purchase order: matched</li>
                  <li>
                    Receipt: {index === 1 ? 'quantity differs' : 'matched'}
                  </li>
                  <li>Invoice: {index < 2 ? 'received' : 'pending'}</li>
                </ul>
                <CollapsibleSection title="More details">
                  <p>Review invoice and payment details.</p>
                </CollapsibleSection>
              </div>
            ),
          }))}
        />
      </Example>
    </>
  );
}
