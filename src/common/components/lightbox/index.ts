/**
 * The image lightbox — `yet-another-react-lightbox`, wrapped once.
 *
 * `LightboxGroup` is mounted by each surface's layout; `LightboxTrigger` goes around any
 * real photograph; `LightboxAside` (prompt 19) hands the viewer a detail page's title,
 * facts and description for its sidebar at ≥1280px. All three are client leaves, and they
 * are all product code imports: the library itself is reached from nowhere else, so its
 * version, its stylesheet and its re-skin (`variants/lightbox.ts`) each have exactly one
 * place to change.
 */
export { LightboxAside, type LightboxAsideProps } from './LightboxAside';
export { LightboxGroup, type LightboxGroupProps } from './LightboxGroup';
export { LightboxTrigger, type LightboxTriggerProps } from './LightboxTrigger';
