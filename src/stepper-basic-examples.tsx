import { h } from 'preact';
import { Alert, Stepper } from '@revolist/ui/preact';
import './stepper-basic-examples.css';
import { SvgIcon } from '@revolist/ui/icons/icon';
import accountIcon from '@fortawesome/fontawesome-free/svgs/solid/user.svg?raw';
import billingIcon from '@fortawesome/fontawesome-free/svgs/solid/credit-card.svg?raw';
import launchIcon from '@fortawesome/fontawesome-free/svgs/solid/rocket.svg?raw';
import { Example } from './catalog';

/** Small, self-contained starting points for common stepper configurations. */
export function StepperBasicExamples() {
  return (
    <>
      <Example title="Basic numbered steps">
        <Stepper
          label="Basic numbered steps"
          orientation="horizontal"
          steps={[
            { id: 'details', label: 'Details' },
            { id: 'review', label: 'Review' },
            { id: 'confirm', label: 'Confirm' },
          ]}
        />
      </Example>
      <Example title="Completed steps">
        <Stepper
          label="Completed steps"
          orientation="horizontal"
          defaultStep={2}
          steps={[
            { id: 'account', label: 'Account' },
            { id: 'profile', label: 'Profile' },
            { id: 'finish', label: 'Finish' },
          ]}
        />
      </Example>
      <Example title="Loading current step">
        <Stepper
          label="Loading current step"
          orientation="horizontal"
          defaultStep={1}
          loading
          busyLabel="Saving changes"
          steps={[
            { id: 'edit', label: 'Edit' },
            { id: 'save', label: 'Save' },
            { id: 'finish', label: 'Finish' },
          ]}
        />
      </Example>
      <Example title="Steps with icons and status">
        <Stepper
          label="Steps with icons and status"
          orientation="horizontal"
          defaultStep={1}
          steps={[
            {
              id: 'account',
              label: 'Account',
              icon: <SvgIcon svg={accountIcon} size={14} />,
              status: 'Verified',
              statusTone: 'success',
            },
            {
              id: 'billing',
              label: 'Billing',
              icon: <SvgIcon svg={billingIcon} size={14} />,
              status: 'In review',
              statusTone: 'warning',
            },
            {
              id: 'launch',
              label: 'Launch',
              icon: <SvgIcon svg={launchIcon} size={14} />,
              status: 'Pending',
            },
          ]}
        />
      </Example>
      <Example title="Steps with descriptions">
        <Stepper
          label="Steps with descriptions"
          orientation="horizontal"
          defaultStep={1}
          steps={[
            { id: 'plan', label: 'Plan', description: 'Define the scope' },
            { id: 'build', label: 'Build', description: 'Complete the work' },
            { id: 'share', label: 'Share', description: 'Publish the result' },
          ]}
        />
      </Example>
      <Example title="Progress with titles">
        <Stepper
          label="Progress with titles"
          orientation="horizontal"
          defaultStep={1}
          showProgress
          progressLabel="Setup completed"
          steps={[
            { id: 'workspace', label: 'Workspace' },
            { id: 'members', label: 'Members' },
            { id: 'settings', label: 'Settings' },
          ]}
        />
      </Example>
      <Example title="Content for each step">
        <Stepper
          label="Content for each step"
          className="stepper-alert-example"
          orientation="horizontal"
          defaultStep={0}
          steps={[
            {
              id: 'profile',
              label: 'Profile',
              content: <Alert>Add your name and contact details.</Alert>,
            },
            {
              id: 'preferences',
              label: 'Preferences',
              content: <Alert>Choose your notification preferences.</Alert>,
            },
            {
              id: 'review',
              label: 'Review',
              content: <Alert>Review your settings before continuing.</Alert>,
            },
          ]}
        />
      </Example>
      <Example title="Vertical steps with descriptions">
        <Stepper
          label="Vertical steps with descriptions"
          orientation="vertical"
          defaultStep={1}
          steps={[
            {
              id: 'request',
              label: 'Request',
              description: 'Submit the request',
            },
            {
              id: 'review',
              label: 'Review',
              description: 'Check the information',
            },
            {
              id: 'approve',
              label: 'Approve',
              description: 'Confirm the decision',
            },
          ]}
        />
      </Example>
    </>
  );
}
