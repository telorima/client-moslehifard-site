/**
 * COLLECTION PRIMITIVES — the pieces every list-and-detail section is built from.
 *
 * Three modules render the same two screens against different records: `projects`,
 * `design` and `media`. What they share sits here rather than being imported sideways,
 * which lint bans and which would make any one of the three undeletable. What they do NOT
 * share — the card, the screen, the detail page, the field set — stays in the module,
 * because those differ in exactly the ways the sections differ.
 *
 * The line: a piece belongs here when its BEHAVIOUR is shared (the reveal observer, the
 * seed arithmetic, the empty-value rule), not merely when its markup rhymes.
 */
export { BackLink, type BackLinkProps } from './BackLink';
export { CardFacts, type CardFactsProps } from './CardFacts';
export { CardPlate, type CardPlateProps } from './CardPlate';
export { CardReveal } from './CardReveal';
export {
  DETAIL_BODY_FRACTION,
  DetailPlates,
  HEAD_PLATE_COUNT,
  SPLIT_BODY_SHARE,
  type DetailPlatesProps,
} from './DetailPlates';
export { GalleryBand, type GalleryBandProps } from './GalleryBand';
export { FilterFactRows, type FilterFactRowsProps } from './FilterFactRows';
export { FilterRail, type FilterRailProps } from './FilterRail';
export { GridSkeleton, type GridSkeletonProps } from './GridSkeleton';
export { RailDrawer, type RailDrawerProps } from './RailDrawer';
export { SpecRow, type SpecRowProps } from './SpecRow';
