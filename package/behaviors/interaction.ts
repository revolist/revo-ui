export type InteractionSource =
  | 'keyboard'
  | 'pointer'
  | 'programmatic'
  | 'agent';

export interface InteractionDetails<Reason extends string = string> {
  readonly reason: Reason;
  readonly source: InteractionSource;
  readonly event?: Event;
}

export type PopupDismissReason = 'escape' | 'outside-press' | 'anchor-press';

export interface PopupDismissDetails extends InteractionDetails<PopupDismissReason> {
  readonly restoreFocus: boolean;
}
