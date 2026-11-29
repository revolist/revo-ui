import { h } from 'preact';
import { Badge, Button, Stepper, Tooltip } from '@revolist/ui/preact';
import { SvgIcon } from '@revolist/ui/icons/icon';
import anchorIcon from '@fortawesome/fontawesome-free/svgs/solid/anchor.svg?raw';
import arrowIcon from '@fortawesome/fontawesome-free/svgs/solid/arrow-right.svg?raw';
import checkIcon from '@fortawesome/fontawesome-free/svgs/solid/circle-check.svg?raw';
import clipboardIcon from '@fortawesome/fontawesome-free/svgs/solid/clipboard-check.svg?raw';
import locationIcon from '@fortawesome/fontawesome-free/svgs/solid/location-dot.svg?raw';
import pauseIcon from '@fortawesome/fontawesome-free/svgs/solid/pause.svg?raw';
import planeIcon from '@fortawesome/fontawesome-free/svgs/solid/plane.svg?raw';
import searchIcon from '@fortawesome/fontawesome-free/svgs/solid/magnifying-glass.svg?raw';
import shieldIcon from '@fortawesome/fontawesome-free/svgs/solid/shield-halved.svg?raw';
import rotateIcon from '@fortawesome/fontawesome-free/svgs/solid/rotate-left.svg?raw';
import truckIcon from '@fortawesome/fontawesome-free/svgs/solid/truck-fast.svg?raw';
import waterIcon from '@fortawesome/fontawesome-free/svgs/solid/water.svg?raw';
import { Example } from './catalog';
import './stepper-route-examples.css';

/** Concrete tracking and workflow cases using the same shared Stepper API. */
export function StepperCaseExamples() {
  return (
    <>
      <Example title="Inline step titles">
        <Stepper
          label="Inline step titles"
          orientation="horizontal"
          labelPlacement="inline"
          scrollable
          defaultStep={1}
          steps={[
            {
              id: 'details',
              label: 'Details',
              content: <p>Enter your details.</p>,
            },
            {
              id: 'review',
              label: 'Review',
              content: <p>Review your information.</p>,
            },
            {
              id: 'confirm',
              label: 'Confirm',
              content: <p>Confirm your choices.</p>,
            },
          ]}
        />
      </Example>
      <Example title="Refund resolution phases">
        <Stepper
          label="Refund resolution phases"
          orientation="horizontal"
          appearance="phases"
          defaultStep={1}
          loading
          busyLabel="Reviewing refund"
          steps={[
            {
              id: 'request',
              leading: 'Phase 1',
              label: 'Request',
              content: <p>Receive the refund request.</p>,
            },
            {
              id: 'review',
              leading: 'Phase 2',
              label: 'Review',
              content: <p>Review the return and payment.</p>,
            },
            {
              id: 'approve',
              leading: 'Phase 3',
              label: 'Approve',
              content: <p>Approve the refund amount.</p>,
            },
            {
              id: 'refund',
              leading: 'Phase 4',
              label: 'Refund',
              content: <p>Return the payment to the customer.</p>,
            },
          ]}
        />
      </Example>
      <Example title="Delivery address stops">
        <Stepper
          label="Delivery address stops"
          orientation="vertical"
          connector="dashed"
          step={2}
          steps={[
            { id: 'depot', label: 'Depot', time: '08:00' },
            { id: 'oak', label: '12 Oak Street', time: '09:15' },
            { id: 'pine', label: '48 Pine Avenue', time: '10:30' },
            { id: 'cedar', label: '21 Cedar Road', time: '11:45' },
            { id: 'return', label: 'Return to depot', time: '13:00' },
          ].map(({ id, label, time }, index) => ({
            id,
            label,
            status: index === 2 ? 'On time' : undefined,
            statusTone: index === 2 ? 'success' : undefined,
            details: (
              <Tooltip text={`Arrival ${time}`}>
                <Button
                  type="button"
                  variant="link"
                  size="compact"
                  className="stepper-arrival-link"
                  aria-label={`Arrival time for ${label}`}
                >
                  Arrival time
                </Button>
              </Tooltip>
            ),
          }))}
        />
      </Example>
      <Example title="Delivery run details">
        <Stepper
          label="Delivery run details"
          orientation="vertical"
          connector="dashed"
          defaultStep={1}
          steps={[
            {
              id: 'load',
              label: 'Loading',
              status: 'Complete · 08:00',
              details: (
                <p class="stepper-route-note">Gate 3 · 12 packages loaded</p>
              ),
            },
            {
              id: 'depot',
              label: 'North depot',
              status: 'In transit · ETA 10:30',
              connectorMarker: <SvgIcon svg={arrowIcon} size={12} />,
              details: (
                <div>
                  <dl class="stepper-route-meta">
                    <dt>Estimated arrival</dt>
                    <dd>
                      <Badge variant="neutral">10:30</Badge>
                    </dd>
                    <dt>Delay</dt>
                    <dd>None</dd>
                    <dt>Vehicle charge</dt>
                    <dd>78%</dd>
                  </dl>
                  <Tooltip text="Arrival estimated at 10:30">
                    <Button
                      type="button"
                      variant="link"
                      size="compact"
                      className="stepper-arrival-link"
                    >
                      Arrival details
                    </Button>
                  </Tooltip>
                </div>
              ),
            },
            {
              id: 'customer',
              label: 'Customer',
              status: 'Scheduled · 12:00',
              details: (
                <p class="stepper-route-note">Delivery window: 12:00–13:00</p>
              ),
            },
            { id: 'return', label: 'Return', status: 'Pending · 15:00' },
          ]}
        />
      </Example>
      <Example title="Delivery run checkpoints" wide>
        <Stepper
          className="stepper-route-horizontal stepper-delivery-run"
          label="Delivery run checkpoints"
          orientation="horizontal"
          indicatorStyle="outlined"
          connector="dotted"
          scrollable
          defaultStep={3}
          previousLabel="Previous"
          nextLabel="Next"
          completedContent={<p>Delivery run complete.</p>}
          steps={[
            {
              id: 'loaded',
              label: 'Loaded',
              rows: [
                ['Time', '15:08'],
                ['Depot', 'B23'],
                ['Agent', 'Mark'],
              ],
              summary: 'The shipment was loaded at depot B23.',
            },
            {
              id: 'out',
              label: 'Out',
              rows: [
                ['Time', '15:10'],
                ['Gate', 'A3'],
                ['Status', 'On time'],
              ],
              summary: 'The vehicle left through gate A3.',
            },
            {
              id: 'transit',
              label: 'Transit',
              rows: [
                ['Time', '15:18'],
                ['Speed', '18 km/h'],
                ['Delay', '+6 min'],
              ],
              summary: 'The vehicle is travelling to its final stop.',
            },
            {
              id: 'delivery',
              label: 'Delivery',
              rows: [
                ['Time', '15:28'],
                ['Stop', '8/8'],
                ['ETA', '5 min'],
              ],
              summary: 'Last of 8 stops, arriving in about 5 minutes.',
            },
            {
              id: 'return',
              label: 'Return',
              rows: [
                ['Time', '15:45'],
                ['Depot', 'B23'],
                ['Battery', '62%'],
              ],
              summary: 'Return to depot after delivery.',
            },
          ].map(({ id, label, rows, summary }) => ({
            id,
            label,
            details: (
              <dl class="stepper-route-checkpoint-meta">
                {rows.map(([name, value]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            ),
            content: <p>{summary}</p>,
          }))}
        />
      </Example>
      <Example title="Order tracking stages" wide>
        <Stepper
          className="stepper-route-wide"
          label="Order tracking stages"
          orientation="horizontal"
          scrollable
          connector="dashed"
          defaultStep={3}
          steps={[
            {
              id: 'placed',
              label: 'Placed',
              content: <p>Your order has been placed.</p>,
            },
            {
              id: 'confirmed',
              label: 'Confirmed',
              content: <p>Your order has been confirmed.</p>,
            },
            {
              id: 'packed',
              label: 'Packed',
              content: <p>Your order is packed.</p>,
            },
            {
              id: 'transit',
              label: 'In transit',
              icon: <SvgIcon svg={planeIcon} size={14} />,
              status: 'On the way',
              content: <p>Your order is on the way.</p>,
            },
            {
              id: 'out',
              label: 'Out for delivery',
              content: <p>Your order is out for delivery.</p>,
            },
            {
              id: 'delivered',
              label: 'Delivered',
              content: <p>Your order has been delivered.</p>,
            },
          ]}
        />
      </Example>
      <Example title="Outlined proposal stages" wide>
        <Stepper
          label="Outlined proposal"
          appearance="chevrons"
          chevronStyle="outline"
          orientation="horizontal"
          scrollable
          defaultStep={2}
          showProgress
          progressLabel="Proposal progress"
          steps={[
            { id: 'brief', label: 'Brief', content: <p>Prepare the brief.</p> },
            {
              id: 'draft',
              label: 'Draft',
              content: <p>Draft the proposal.</p>,
            },
            {
              id: 'review',
              label: 'Review',
              content: <p>Review the proposal.</p>,
            },
            {
              id: 'approve',
              label: 'Approve',
              content: <p>Approve the proposal.</p>,
            },
            { id: 'send', label: 'Send', content: <p>Send the proposal.</p> },
            {
              id: 'sign',
              label: 'Sign',
              content: <p>Record the signature.</p>,
            },
          ]}
        />
      </Example>
      <Example title="Contract stage arrows" wide>
        <Stepper
          label="Contract stages"
          appearance="chevrons"
          chevronStyle="minimal"
          orientation="horizontal"
          scrollable
          defaultStep={2}
          loading
          busyLabel="Reviewing contract"
          steps={[
            {
              id: 'draft',
              label: 'Draft',
              content: <p>Prepare the contract.</p>,
            },
            { id: 'terms', label: 'Terms', content: <p>Confirm the terms.</p> },
            {
              id: 'review',
              label: 'Review',
              content: <p>Review the contract.</p>,
            },
            {
              id: 'approve',
              label: 'Approve',
              content: <p>Approve the terms.</p>,
            },
            { id: 'sign', label: 'Sign', content: <p>Sign the contract.</p> },
            {
              id: 'archive',
              label: 'Archive',
              content: <p>Store the signed contract.</p>,
            },
          ]}
        />
      </Example>
      <Example title="Incident icon tiles">
        <Stepper
          label="Incident icon tiles"
          appearance="tiles"
          orientation="horizontal"
          defaultStep={1}
          steps={[
            {
              id: 'detect',
              label: 'Detect',
              icon: <SvgIcon svg={searchIcon} size={14} />,
              keepIconOnComplete: true,
              content: <p>Detect the incident.</p>,
            },
            {
              id: 'respond',
              label: 'Respond',
              icon: <SvgIcon svg={shieldIcon} size={14} />,
              content: <p>Coordinate the response.</p>,
            },
            {
              id: 'recover',
              label: 'Recover',
              icon: <SvgIcon svg={rotateIcon} size={14} />,
              content: <p>Restore the service.</p>,
            },
            {
              id: 'review',
              label: 'Review',
              icon: <SvgIcon svg={clipboardIcon} size={14} />,
              content: <p>Review the incident.</p>,
            },
          ]}
        />
      </Example>
      <Example title="Rollback step cards">
        <Stepper
          label="Rollback steps"
          orientation="horizontal"
          appearance="cards"
          defaultStep={1}
          previousLabel="Back"
          nextLabel="Next"
          completedContent={<p>Rollback complete.</p>}
          steps={[
            {
              id: 'identify',
              label: 'Identify',
              icon: <SvgIcon svg={searchIcon} size={14} />,
              keepIconOnComplete: true,
              content: <p>Identify the failing release.</p>,
            },
            {
              id: 'stop',
              label: 'Stop traffic',
              icon: <SvgIcon svg={pauseIcon} size={14} />,
              content: <p>Pause traffic to the affected version.</p>,
            },
            {
              id: 'restore',
              label: 'Restore',
              icon: <SvgIcon svg={rotateIcon} size={14} />,
              content: <p>Restore the last healthy release.</p>,
            },
            {
              id: 'verify',
              label: 'Verify',
              icon: <SvgIcon svg={checkIcon} size={14} />,
              content: <p>Verify service health and notify the team.</p>,
            },
          ]}
        />
      </Example>
      <Example title="Rollback card rail">
        <Stepper
          label="Rollback card rail"
          orientation="vertical"
          appearance="cards"
          defaultStep={1}
          previousLabel="Previous"
          nextLabel="Next"
          steps={[
            {
              id: 'inspect',
              label: 'Inspect',
              status: 'Complete',
              icon: <SvgIcon svg={searchIcon} size={14} />,
              content: <p>Inspect the incident timeline.</p>,
            },
            {
              id: 'revert',
              label: 'Revert',
              status: 'In progress',
              icon: <SvgIcon svg={rotateIcon} size={14} />,
              content: <p>Revert the failing deployment.</p>,
            },
            {
              id: 'verify',
              label: 'Verify',
              status: 'Pending',
              icon: <SvgIcon svg={checkIcon} size={14} />,
              content: <p>Verify the rollback.</p>,
            },
            {
              id: 'report',
              label: 'Report',
              status: 'Pending',
              icon: <SvgIcon svg={clipboardIcon} size={14} />,
              content: <p>Share the recovery report.</p>,
            },
          ]}
        />
      </Example>
      <Example title="Proposal approval stages" wide>
        <Stepper
          label="Proposal approval"
          appearance="chevrons"
          orientation="horizontal"
          scrollable
          defaultStep={2}
          loading
          busyLabel="Reviewing"
          steps={[
            {
              id: 'brief',
              label: 'Brief',
              content: <p>Prepare the customer brief.</p>,
            },
            {
              id: 'draft',
              label: 'Draft',
              content: <p>Draft the proposal.</p>,
            },
            {
              id: 'review',
              label: 'Review',
              content: <p>Review the proposal with stakeholders.</p>,
            },
            {
              id: 'pricing',
              label: 'Pricing',
              content: <p>Confirm the commercial terms.</p>,
            },
            {
              id: 'legal',
              label: 'Legal',
              content: <p>Review the agreement.</p>,
            },
            {
              id: 'approval',
              label: 'Approval',
              content: <p>Approve the final proposal.</p>,
            },
            {
              id: 'send',
              label: 'Send',
              content: <p>Send the proposal to the customer.</p>,
            },
            {
              id: 'signed',
              label: 'Signed',
              content: <p>Record the signed agreement.</p>,
            },
          ]}
        />
      </Example>
      <Example title="Incident status list">
        <Stepper
          label="Incident status list"
          orientation="vertical"
          appearance="status"
          defaultStep={1}
          steps={[
            {
              id: 'identify',
              label: 'Identify',
              status: 'Complete',
              content: <p>The alert has been confirmed.</p>,
            },
            {
              id: 'mitigate',
              label: 'Mitigate',
              status: 'In progress',
              content: <p>The team is reducing customer impact.</p>,
            },
            {
              id: 'recover',
              label: 'Recover',
              status: 'Pending',
              content: <p>Restore normal service after the mitigation.</p>,
            },
            {
              id: 'review',
              label: 'Review',
              status: 'Pending',
              content: <p>Record the incident review.</p>,
            },
          ]}
        />
      </Example>
      <Example title="Incident progress bars">
        <Stepper
          label="Incident progress bars"
          orientation="vertical"
          appearance="bar"
          defaultStep={1}
          steps={[
            {
              id: 'detect',
              label: 'Detect',
              description: 'Alert received',
              content: <p>The team detected the issue.</p>,
            },
            {
              id: 'respond',
              label: 'Respond',
              description: 'Investigating',
              content: <p>Investigation is underway.</p>,
            },
            {
              id: 'resolve',
              label: 'Resolve',
              description: 'Pending',
              content: <p>Apply and verify the fix.</p>,
            },
          ]}
        />
      </Example>
      <Example title="Shipment checkpoints">
        <Stepper
          label="Shipment checkpoints"
          orientation="horizontal"
          appearance="dots"
          connector="dashed"
          scrollable
          defaultStep={1}
          steps={[
            {
              id: 'loading',
              label: 'Loading',
              leading: '08:15',
              status: 'Departed',
              content: <p>The shipment left the warehouse.</p>,
            },
            {
              id: 'transfer',
              label: 'Transfer',
              leading: '11:30',
              status: 'In transit',
              connectorMarker: <SvgIcon svg={arrowIcon} size={12} />,
              content: <p>The shipment is moving between depots.</p>,
            },
            {
              id: 'local',
              label: 'Local depot',
              leading: 'ETA 14:00',
              status: 'Expected',
              content: <p>The local depot will receive the shipment.</p>,
            },
            {
              id: 'delivery',
              label: 'Delivered',
              leading: 'ETA 17:00',
              status: 'Pending',
              content: <p>Delivery is scheduled for this afternoon.</p>,
            },
          ]}
        />
      </Example>
      <Example title="Compact workspace setup">
        <Stepper
          label="Compact workspace setup"
          appearance="dots"
          orientation="horizontal"
          hideLabels
          previousLabel="Back"
          nextLabel="Next"
          completedContent={<p>Workspace is ready.</p>}
          steps={[
            {
              id: 'profile',
              label: 'Profile',
              content: (
                <div>
                  <h4>Profile</h4>
                  <p>Add your name and role.</p>
                </div>
              ),
            },
            {
              id: 'workspace',
              label: 'Workspace',
              content: (
                <div>
                  <h4>Workspace</h4>
                  <p>Name the workspace for your team.</p>
                </div>
              ),
            },
            {
              id: 'team',
              label: 'Team',
              content: (
                <div>
                  <h4>Team</h4>
                  <p>Invite your collaborators.</p>
                </div>
              ),
            },
            {
              id: 'preferences',
              label: 'Preferences',
              content: (
                <div>
                  <h4>Preferences</h4>
                  <p>Choose your default settings.</p>
                </div>
              ),
            },
            {
              id: 'review',
              label: 'Review',
              content: (
                <div>
                  <h4>Review</h4>
                  <p>Confirm your setup.</p>
                </div>
              ),
            },
          ]}
        />
      </Example>
      <Example title="Billing setup segments">
        <Stepper
          label="Billing setup"
          appearance="segments"
          segmentPosition="end"
          orientation="horizontal"
          defaultStep={1}
          previousLabel="Back"
          nextLabel="Next"
          completedContent={<p>Billing is ready.</p>}
          steps={[
            {
              id: 'company',
              label: 'Company',
              accent: 'success',
              content: <p>Enter your company information.</p>,
            },
            {
              id: 'address',
              label: 'Address',
              accent: 'accent',
              content: <p>Confirm your billing address.</p>,
            },
            {
              id: 'payment',
              label: 'Payment',
              accent: 'warning',
              content: <p>Choose a payment method.</p>,
            },
            {
              id: 'review',
              label: 'Review',
              accent: 'danger',
              content: <p>Review billing details.</p>,
            },
          ]}
        />
      </Example>
      <Example title="Payment method stages">
        <Stepper
          label="Payment method"
          appearance="segments"
          orientation="horizontal"
          defaultStep={0}
          steps={[
            {
              id: 'number',
              label: 'Card number',
              accent: 'accent',
              content: (
                <p>Enter the card number securely in your payment provider.</p>
              ),
            },
            {
              id: 'expiry',
              label: 'Expiry',
              accent: 'success',
              content: <p>Enter the expiration date.</p>,
            },
            {
              id: 'address',
              label: 'Address',
              accent: 'warning',
              content: <p>Confirm the billing address.</p>,
            },
            {
              id: 'confirm',
              label: 'Confirm',
              accent: 'danger',
              content: <p>Confirm the payment method.</p>,
            },
          ]}
        />
      </Example>
      <Example title="Long-distance delivery route" wide>
        <Stepper
          className="stepper-route-wide"
          label="Long-distance delivery"
          orientation="horizontal"
          scrollable
          connector="dashed"
          defaultStep={2}
          showProgress
          progressLabel="Delivery progress"
          steps={[
            {
              id: 'memphis',
              label: 'Memphis',
              status: 'Departed 06:00',
              statusTone: 'success',
              icon: <SvgIcon svg={locationIcon} size={14} />,
              keepIconOnComplete: true,
            },
            {
              id: 'little-rock',
              label: 'Little Rock',
              status: 'Rest stop · 8 h',
              statusTone: 'warning',
              connectorMarker: <SvgIcon svg={truckIcon} size={14} />,
            },
            {
              id: 'oklahoma',
              label: 'Oklahoma City',
              status: 'In transit · ETA 14:00',
              icon: <SvgIcon svg={locationIcon} size={14} />,
            },
            { id: 'amarillo', label: 'Amarillo', status: 'Expected tomorrow' },
            { id: 'albuquerque', label: 'Albuquerque', status: 'Fuel stop' },
            { id: 'flagstaff', label: 'Flagstaff', status: 'Rest stop · 8 h' },
            { id: 'los-angeles', label: 'Los Angeles', status: 'Destination' },
          ]}
        />
      </Example>
      <Example title="Onboarding breadcrumb">
        <Stepper
          label="Onboarding"
          orientation="horizontal"
          appearance="breadcrumb"
          defaultStep={1}
          showProgress
          progressAppearance="segments"
          progressLabel="Onboarding progress"
          previousLabel="Back"
          nextLabel="Next"
          completedContent={<p>Onboarding complete.</p>}
          steps={[
            {
              id: 'account',
              label: 'Account',
              content: <p>Create an account for your team.</p>,
            },
            {
              id: 'team',
              label: 'Team',
              content: <p>Invite the people you work with.</p>,
            },
            {
              id: 'goals',
              label: 'Goals',
              content: <p>Choose your first goal.</p>,
            },
            {
              id: 'preferences',
              label: 'Preferences',
              content: <p>Choose your notification preferences.</p>,
            },
            {
              id: 'welcome',
              label: 'Welcome',
              content: <p>Review your workspace and get started.</p>,
            },
          ]}
        />
      </Example>
      <Example title="Onboarding dot track">
        <Stepper
          label="Onboarding dot track"
          orientation="horizontal"
          appearance="dots"
          defaultStep={2}
          steps={[
            {
              id: 'account',
              label: 'Account',
              content: <p>Create your account.</p>,
            },
            {
              id: 'profile',
              label: 'Profile',
              content: <p>Complete your profile.</p>,
            },
            { id: 'team', label: 'Team', content: <p>Meet your new team.</p> },
            {
              id: 'training',
              label: 'Training',
              content: <p>Choose your training.</p>,
            },
            {
              id: 'ready',
              label: 'Ready',
              content: <p>Start your first day.</p>,
            },
          ]}
        />
      </Example>
      <Example title="Sales pipeline chevrons" wide>
        <Stepper
          className="stepper-sales-pipeline"
          label="Sales pipeline"
          orientation="horizontal"
          appearance="chevrons"
          chevronStyle="pipeline"
          scrollable
          defaultStep={2}
          previousLabel="Previous"
          nextLabel="Next"
          completedContent={<p>Sales process complete.</p>}
          steps={[
            {
              id: 'lead',
              label: 'Lead',
              summary: 'Identify a potential customer and their needs.',
            },
            {
              id: 'contact',
              label: 'Contact',
              summary: 'Start a conversation and arrange an introduction.',
            },
            {
              id: 'qualify',
              label: 'Qualify',
              summary: 'Confirm the budget, decision makers, and timeline.',
            },
            {
              id: 'discovery',
              label: 'Discovery',
              summary: 'Explore the customer’s goals and requirements.',
            },
            {
              id: 'proposal',
              label: 'Proposal',
              summary: 'Present a solution and pricing for review.',
            },
            {
              id: 'negotiation',
              label: 'Negotiation',
              summary: 'Agree on the scope, terms, and next steps.',
            },
            {
              id: 'approval',
              label: 'Approval',
              summary: 'Obtain the final decision and record the agreement.',
            },
          ].map(({ id, label, summary }, index) => ({
            id,
            label,
            content: (
              <>
                <span class="stepper-sales-stage">Stage {index + 1} of 7</span>
                <p>{summary}</p>
              </>
            ),
          }))}
        />
      </Example>
      <Example title="Freight route checkpoints" wide>
        <Stepper
          className="stepper-route-horizontal stepper-freight-run"
          label="Freight route checkpoints"
          orientation="horizontal"
          indicatorStyle="outlined"
          scrollable
          defaultStep={2}
          previousLabel="Previous"
          nextLabel="Next"
          completedContent={<p>Freight route complete.</p>}
          steps={[
            {
              id: 'sgsin',
              label: 'SGSIN',
              leading: 'Maersk Sealand · 214E',
              rows: [
                ['Loaded', '16 May'],
                ['Departed', '17 May'],
                ['Captain', 'M. Walberg'],
                ['B/L', 'MSK8842A'],
              ],
              summary: 'Loaded in Singapore for the voyage west.',
            },
            {
              id: 'lkcmb',
              label: 'LKCMB',
              leading: 'MSC Aurora · 088W',
              rows: [
                ['Arrived', '21 May'],
                ['Departed', '22 May'],
                ['Containers', '4 × 40HC'],
                ['Transship', 'Done'],
              ],
              summary: 'Transferred to MSC Aurora in Colombo.',
            },
            {
              id: 'egpsd',
              label: 'EGPSD',
              leading: 'MSC Aurora · 088W',
              rows: [
                ['Passed', '26 May'],
                ['Speed', '18 kn'],
                ['Delay', '+1 day'],
                ['Next port', 'NLRTM'],
              ],
              summary:
                'Through the Suez Canal on 26 May at 18 knots, now a day behind.',
            },
            {
              id: 'nlrtm',
              label: 'NLRTM',
              leading: 'MSC Aurora · ECT Delta',
              rows: [
                ['ETA', '03 Jun'],
                ['ETD', '04 Jun'],
                ['Unload', '1 × 40HC'],
                ['Customs', 'Pending'],
              ],
              summary: 'Arrive in Rotterdam for customs and unloading.',
            },
            {
              id: 'deham',
              label: 'DEHAM',
              leading: 'DB Cargo · 4410',
              rows: [
                ['ETA', '06 Jun'],
                ['ETD', '07 Jun'],
                ['Unload', '3 × 40HC'],
                ['Onward', 'Rail'],
              ],
              summary: 'Continue by rail to Hamburg.',
            },
          ].map(({ id, label, leading, rows, summary }) => ({
            id,
            label,
            leading,
            icon: <SvgIcon svg={anchorIcon} size={14} />,
            keepIconOnComplete: true,
            connectorMarker:
              id === 'egpsd' ? (
                <SvgIcon svg={waterIcon} size={14} />
              ) : undefined,
            details: (
              <dl class="stepper-route-checkpoint-meta">
                {rows.map(([name, value]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            ),
            content: <p>{summary}</p>,
          }))}
        />
      </Example>
      <Example title="Freight route">
        <Stepper
          label="Freight route"
          orientation="vertical"
          connector="dashed"
          step={2}
          steps={[
            {
              id: 'singapore',
              label: 'Singapore',
              description: 'Origin',
              status: 'Departed 2 Jun',
              details: (
                <p class="stepper-route-note">
                  Carrier: Northstar · Voyage 42 ·{' '}
                  <span class="stepper-route-date">2 Jun</span>
                </p>
              ),
            },
            {
              id: 'colombo',
              label: 'Colombo',
              description: 'Transfer',
              status: 'Departed 8 Jun',
              connectorMarker: <SvgIcon svg={arrowIcon} size={12} />,
              details: (
                <p class="stepper-route-note">
                  Carrier: Northstar · Voyage 42 ·{' '}
                  <span class="stepper-route-date">8 Jun</span>
                </p>
              ),
            },
            {
              id: 'suez',
              label: 'Suez',
              description: 'In transit',
              status: 'ETA 18 Jun',
              details: (
                <details class="stepper-route-disclosure">
                  <summary>Route details</summary>
                  <p class="stepper-route-note">
                    Carrier: Northstar · Voyage 42
                  </p>
                </details>
              ),
            },
            {
              id: 'rotterdam',
              label: 'Rotterdam',
              description: 'Transfer',
              status: 'ETA 24 Jun',
              details: (
                <p class="stepper-route-note">
                  Carrier: Northstar · Voyage 42 ·{' '}
                  <span class="stepper-route-date">24 Jun</span>
                </p>
              ),
            },
            {
              id: 'hamburg',
              label: 'Hamburg',
              description: 'Destination',
              status: 'ETA 27 Jun',
              details: (
                <p class="stepper-route-note">
                  Carrier: Northstar · Voyage 42 ·{' '}
                  <span class="stepper-route-date">27 Jun</span>
                </p>
              ),
            },
          ]}
        />
      </Example>
      <Example title="Incident response rail">
        <Stepper
          label="Incident response"
          orientation="vertical"
          appearance="rail"
          defaultStep={1}
          steps={[
            {
              id: 'detect',
              label: 'Detect',
              description: 'Alert acknowledged',
              status: 'Complete',
              content: <p>The alert was acknowledged at 09:12.</p>,
            },
            {
              id: 'contain',
              label: 'Contain',
              description: 'Mitigate customer impact',
              status: 'In progress',
              content: <p>Traffic is being moved to a healthy region.</p>,
            },
            {
              id: 'recover',
              label: 'Recover',
              description: 'Restore normal service',
              status: 'Pending',
              content: (
                <p>Confirm service health before closing the incident.</p>
              ),
            },
          ]}
        />
      </Example>
      <Example title="Processing step">
        <Stepper
          label="Publish application"
          orientation="horizontal"
          defaultStep={1}
          busy
          busyLabel="Publishing"
          steps={[
            { id: 'prepare', label: 'Prepare' },
            {
              id: 'publish',
              label: 'Publish',
              description: 'Uploading assets',
            },
            { id: 'verify', label: 'Verify' },
          ]}
        />
      </Example>
    </>
  );
}
