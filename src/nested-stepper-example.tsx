import { h } from 'preact';
import { useState } from 'preact/hooks';
import { Button, Stepper } from '@revolist/ui/preact';
import './nested-stepper-example.css';

const phases = [
  {
    id: 'prepare',
    label: 'Prepare',
    tasks: ['Confirm scope', 'Assign owner', 'Collect requirements'],
  },
  {
    id: 'review',
    label: 'Review',
    tasks: ['Check budget', 'Review risks', 'Approve plan'],
  },
  {
    id: 'launch',
    label: 'Launch',
    tasks: ['Publish', 'Notify team', 'Monitor'],
  },
  {
    id: 'support',
    label: 'Support',
    tasks: ['Review feedback', 'Triage issues', 'Update help', 'Share results'],
  },
  {
    id: 'followup',
    label: 'Follow up',
    tasks: [
      'Measure adoption',
      'Review outcomes',
      'Plan next release',
      'Close project',
    ],
  },
];
const tasks = phases.flatMap((phase, phaseIndex) =>
  phase.tasks.map((label, taskIndex) => ({ phaseIndex, taskIndex, label })),
);

/** One controlled cursor walks tasks across independently expandable phases. */
export function NestedStepperExample({
  accordion = false,
}: {
  accordion?: boolean;
}) {
  const [cursor, setCursor] = useState(0);
  const active = tasks[cursor];
  const selectPhase = (phaseIndex: number) => {
    const index = tasks.findIndex((task) => task.phaseIndex === phaseIndex);
    if (index >= 0) setCursor(index);
  };
  return (
    <div class="nested-workflow-example">
      <Stepper
        label={accordion ? 'Expandable launch phases' : 'Launch phases'}
        orientation="vertical"
        layout={accordion ? 'accordion' : 'standard'}
        step={active.phaseIndex}
        onStepChange={({ step }) => selectPhase(step)}
        steps={phases.map((phase, phaseIndex) => ({
          id: phase.id,
          label: phase.label,
          description: `${phase.tasks.length} tasks`,
          content: (
            <Stepper
              label={`${phase.label} tasks`}
              orientation="vertical"
              step={phaseIndex === active.phaseIndex ? active.taskIndex : 0}
              onStepChange={({ step }) => {
                const index = tasks.findIndex(
                  (task) =>
                    task.phaseIndex === phaseIndex && task.taskIndex === step,
                );
                if (index >= 0) setCursor(index);
              }}
              steps={phase.tasks.map((label, index) => ({
                id: `${phase.id}-${index}`,
                label,
              }))}
            />
          ),
        }))}
      />
      <p class="nested-workflow-example__status" aria-live="polite">
        Task {cursor + 1} of {tasks.length}
        <span class="rv-visually-hidden">: {active.label}</span>
      </p>
      <div class="nested-workflow-example__actions">
        <Button disabled={cursor === 0} onClick={() => setCursor(cursor - 1)}>
          Previous task
        </Button>
        <Button
          variant="primary"
          disabled={cursor === tasks.length - 1}
          onClick={() => setCursor(cursor + 1)}
        >
          Next task
        </Button>
      </div>
    </div>
  );
}
