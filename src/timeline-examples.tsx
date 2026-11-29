import { h } from 'preact';
import { ActivityTimeline, Badge, Spinner } from '@revolist/ui/preact';
import { Example } from './catalog';

export function TimelineExamples() {
  return (
    <>
      <Example title="Basic events">
        <ActivityTimeline
          label="Basic events"
          layout="standard"
          orientation="vertical"
          entries={[
            {
              id: 'Plan',
              avatar: <span aria-hidden="true">✓</span>,
              timestamp: '8 Jan',
              header: 'Plan',
              content: 'The team agreed on the project scope.',
              state: 'complete',
            },
            {
              id: 'Build',
              avatar: <span aria-hidden="true">●</span>,
              timestamp: '12 Jan',
              header: 'Build',
              content: 'The first build is under way.',
              state: 'current',
            },
            {
              id: 'Launch',
              avatar: <span aria-hidden="true">○</span>,
              timestamp: '20 Jan',
              header: 'Launch',
              content: 'Release the finished project.',
              state: 'upcoming',
            },
          ]}
        />
      </Example>
      <Example title="Roadmap with leading dates">
        <ActivityTimeline
          label="Roadmap with leading dates"
          layout="leading"
          orientation="vertical"
          entries={[
            {
              id: 'Research',
              avatar: <span aria-hidden="true">✓</span>,
              timestamp: 'Jan 2026',
              header: 'Research',
              content: 'Interview customers and identify needs.',
              state: 'complete',
            },
            {
              id: 'Prototype',
              avatar: <span aria-hidden="true">●</span>,
              timestamp: 'Mar 2026',
              header: 'Prototype',
              content: 'Test an interactive prototype.',
              state: 'current',
            },
            {
              id: 'Release',
              avatar: <span aria-hidden="true">○</span>,
              timestamp: 'Jun 2026',
              header: 'Release',
              content: 'Make the first release available.',
              state: 'upcoming',
            },
          ]}
        />
      </Example>
      <Example title="Order status">
        <ActivityTimeline
          label="Order status"
          layout="standard"
          orientation="vertical"
          entries={[
            {
              id: 'Ordered',
              avatar: <span aria-hidden="true">✓</span>,
              timestamp: '2 Jun · 09:00',
              header: 'Ordered',
              content: 'Your order has been confirmed.',
              state: 'complete',
              actions: <Badge>Confirmed</Badge>,
            },
            {
              id: 'Shipped',
              avatar: <span aria-hidden="true">●</span>,
              timestamp: '3 Jun · 14:20',
              header: 'Shipped',
              content: 'Your package is with the carrier.',
              state: 'current',
              actions: <Badge>In transit</Badge>,
            },
            {
              id: 'Delivered',
              avatar: <span aria-hidden="true">○</span>,
              timestamp: 'Expected 5 Jun',
              header: 'Delivered',
              content: 'The package is scheduled for delivery.',
              state: 'upcoming',
              actions: <Badge>Pending</Badge>,
            },
          ]}
        />
      </Example>
      <Example title="Git activity">
        <ActivityTimeline
          label="Git activity"
          layout="compact"
          orientation="vertical"
          entries={[
            {
              id: 'Branch created',
              avatar: <span aria-hidden="true">⑂</span>,
              timestamp: '3 days ago',
              header: 'Branch created',
              content: 'Created feature/accessibility from main.',
              state: 'complete',
              actions: <Badge>Branch</Badge>,
            },
            {
              id: 'Change reviewed',
              avatar: <span aria-hidden="true">◉</span>,
              timestamp: 'Yesterday',
              header: 'Change reviewed',
              content: 'Morgan approved the pull request.',
              state: 'current',
              actions: <Badge>Review</Badge>,
            },
            {
              id: 'Merged',
              avatar: <span aria-hidden="true">⑃</span>,
              timestamp: 'Today',
              header: 'Merged',
              content: 'Changes merged into main.',
              state: 'upcoming',
              actions: <Badge>Merge</Badge>,
            },
          ]}
        />
      </Example>
      <Example title="Alternating milestones">
        <ActivityTimeline
          label="Alternating milestones"
          layout="alternating"
          orientation="vertical"
          entries={[
            {
              id: 'Discovery',
              avatar: <span aria-hidden="true">✓</span>,
              timestamp: 'Jan 2026',
              header: 'Discovery',
              content: 'The team completed discovery.',
              state: 'complete',
            },
            {
              id: 'Pilot',
              avatar: <span aria-hidden="true">●</span>,
              timestamp: 'Apr 2026',
              header: 'Pilot',
              content: 'A pilot is running with early customers.',
              state: 'current',
            },
            {
              id: 'Launch',
              avatar: <span aria-hidden="true">○</span>,
              timestamp: 'Sep 2026',
              header: 'Launch',
              content: 'General availability is planned.',
              state: 'upcoming',
            },
          ]}
        />
      </Example>
      <Example title="Pipeline with expandable logs">
        <ActivityTimeline
          label="Pipeline with expandable logs"
          layout="standard"
          orientation="vertical"
          entries={[
            {
              id: 'Build',
              avatar: <span aria-hidden="true">✓</span>,
              timestamp: '1 min 12 sec',
              header: 'Build',
              content: 'Package and compile the application.',
              state: 'complete',
              actions: <Badge>Passed</Badge>,
              details: (
                <details>
                  <summary>View log</summary>
                  <pre>
                    {'Build: output\nCompiled 124 modules successfully.'}
                  </pre>
                </details>
              ),
            },
            {
              id: 'Test',
              avatar: <Spinner label="Running" />,
              timestamp: '3 min 8 sec',
              header: 'Test',
              content: 'Run the automated test suite.',
              state: 'current',
              actions: <Badge>Running</Badge>,
              details: (
                <details>
                  <summary>View log</summary>
                  <pre>{'Test: output\nRunning browser and unit tests.'}</pre>
                </details>
              ),
            },
            {
              id: 'Deploy',
              avatar: <span aria-hidden="true">○</span>,
              timestamp: 'Pending',
              header: 'Deploy',
              content: 'Publish the verified build.',
              state: 'upcoming',
              actions: <Badge>Queued</Badge>,
              details: (
                <details>
                  <summary>View log</summary>
                  <pre>{'Deploy: output\nWaiting for the test stage.'}</pre>
                </details>
              ),
            },
          ]}
        />
      </Example>
      <Example title="Compact roadmap">
        <ActivityTimeline
          label="Compact roadmap"
          layout="compact"
          orientation="vertical"
          entries={[
            {
              id: 'Now',
              avatar: <span aria-hidden="true">✓</span>,
              timestamp: 'Now',
              header: 'Now',
              content: 'Improve keyboard navigation.',
              state: 'complete',
            },
            {
              id: 'Next',
              avatar: <span aria-hidden="true">●</span>,
              timestamp: 'Next quarter',
              header: 'Next',
              content: 'Add reporting exports.',
              state: 'current',
            },
            {
              id: 'Later',
              avatar: <span aria-hidden="true">○</span>,
              timestamp: 'Later',
              header: 'Later',
              content: 'Explore offline support.',
              state: 'upcoming',
            },
          ]}
        />
      </Example>
      <Example title="Horizontal milestones">
        <ActivityTimeline
          label="Horizontal milestones"
          layout="standard"
          orientation="horizontal"
          entries={[
            {
              id: 'Design',
              avatar: <span aria-hidden="true">✓</span>,
              timestamp: 'Jan',
              header: 'Design',
              content: 'Product design approved.',
              state: 'complete',
            },
            {
              id: 'Build',
              avatar: <span aria-hidden="true">●</span>,
              timestamp: 'Apr',
              header: 'Build',
              content: 'Implementation in progress.',
              state: 'current',
            },
            {
              id: 'Release',
              avatar: <span aria-hidden="true">○</span>,
              timestamp: 'Jul',
              header: 'Release',
              content: 'Release to customers.',
              state: 'upcoming',
            },
          ]}
        />
      </Example>
      <Example title="Horizontal leading labels">
        <ActivityTimeline
          label="Horizontal leading labels"
          layout="leading"
          orientation="horizontal"
          entries={[
            {
              id: 'Quarter one',
              avatar: <span aria-hidden="true">✓</span>,
              timestamp: 'Jan–Mar',
              header: 'Quarter one',
              content: 'Research and planning.',
              state: 'complete',
            },
            {
              id: 'Quarter two',
              avatar: <span aria-hidden="true">●</span>,
              timestamp: 'Apr–Jun',
              header: 'Quarter two',
              content: 'Build the first release.',
              state: 'current',
            },
            {
              id: 'Quarter three',
              avatar: <span aria-hidden="true">○</span>,
              timestamp: 'Jul–Sep',
              header: 'Quarter three',
              content: 'Launch and measure adoption.',
              state: 'upcoming',
            },
          ]}
        />
      </Example>
      <Example title="Deployment history">
        <ActivityTimeline
          label="Deployment history"
          layout="compact"
          orientation="vertical"
          entries={[
            {
              id: 'Deployment complete',
              avatar: <span aria-hidden="true">✓</span>,
              timestamp: '10:30',
              header: 'Deployment complete',
              content: 'Production deployment succeeded · main · a71e3f.',
              state: 'complete',
              actions: <Badge>Succeeded</Badge>,
            },
            {
              id: 'Deployment failed',
              avatar: <span aria-hidden="true">×</span>,
              timestamp: '09:12',
              header: 'Deployment failed',
              content: 'Staging deployment failed · feature/search · b38c2a.',
              state: 'error',
              actions: <Badge>Failed</Badge>,
            },
            {
              id: 'Queued',
              avatar: <span aria-hidden="true">○</span>,
              timestamp: 'Yesterday',
              header: 'Queued',
              content: 'Production deployment queued for approval.',
              state: 'upcoming',
              actions: <Badge>Queued</Badge>,
            },
          ]}
        />
      </Example>
      <Example title="Compact horizontal milestones">
        <ActivityTimeline
          label="Compact horizontal milestones"
          layout="compact"
          orientation="horizontal"
          entries={[
            {
              id: 'Version 1',
              avatar: <span aria-hidden="true">✓</span>,
              timestamp: 'Released',
              header: 'Version 1',
              content: 'Initial public release.',
              state: 'complete',
              actions: <Badge>Stable</Badge>,
            },
            {
              id: 'Version 2',
              avatar: <span aria-hidden="true">●</span>,
              timestamp: 'Current',
              header: 'Version 2',
              content: 'Current stable version.',
              state: 'current',
              actions: <Badge>Current</Badge>,
            },
            {
              id: 'Version 3',
              avatar: <span aria-hidden="true">○</span>,
              timestamp: 'Planned',
              header: 'Version 3',
              content: 'Next planned release.',
              state: 'upcoming',
              actions: <Badge>Planned</Badge>,
            },
          ]}
        />
      </Example>
    </>
  );
}
