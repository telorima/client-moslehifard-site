/**
 * The image lightbox — `yet-another-react-lightbox`, wrapped once.
 *
 * `LightboxGroup` is mounted by each surface's layout; `LightboxTrigger` goes around any
 * real photograph. Both are client leaves, and they are all product code imports: the
 * library itself is reached from nowhere else, so its version, its stylesheet and its
 * re-skin (`variants/lightbox.ts`) each have exactly one place to change.
 */
export { LightboxGroup, type LightboxGroupProps } from './LightboxGroup';
export { LightboxTrigger, type LightboxTriggerProps } from './LightboxTrigger';
