// Vue component instances expose their typed attributes through $props.
declare namespace astroHTML.JSX {
  interface ElementAttributesProperty {
    $props: unknown;
  }
}
