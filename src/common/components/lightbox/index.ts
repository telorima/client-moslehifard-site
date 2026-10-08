/**
 * The image lightbox — `yet-another-react-lightbox`, wrapped once.
 *
 * `LightboxGroup` is mounted by each surface's layout; `LightboxTrigger` goes around any
 * real photograph; `LightboxAside` (prompt 19) hands the viewer a detail page's title,
 * facts and description for its sidebar at ≥1280px. `useLightboxGroup` is the group itself,
 * for a caller that opens it with no click (`openFirst`, prompt 32 — the project page's
 * viewer entry), and `LIGHTBOX_SIDE_QUERY` the width from which its sidebar exists. The
 * components are client leaves, and they are all product code imports: the library itself
 * is reached from nowhere else, so its version, its stylesheet and its re-skin
 * (`variants/lightbox.ts`) each have exactly one place to change.
 */
export { LightboxAside, type LightboxAsideProps } from './LightboxAside';
export {
  LIGHTBOX_SIDE_QUERY,
  LightboxGroup,
  useLightboxGroup,
  type LightboxGroupProps,
  type OpenFirstOptions,
} from './LightboxGroup';
export { LightboxTrigger, type LightboxTriggerProps } from './LightboxTrigger';
