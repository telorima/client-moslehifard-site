/**
 * A LATIN RUN IS FORCED LTR; A RUN THAT MIGHT BE EITHER IS NOT.
 *
 * `Lat` grew a second mode in prompt 15 and the difference between them is one CSS
 * cascade fact that is invisible from the markup — so it is pinned here rather than left
 * to a reviewer to re-derive:
 *
 *   `html.is-fa .lat { direction: ltr }` is an AUTHOR rule and beats the UA rule that
 *   `dir="auto"` maps to. So `<span class="lat" dir="auto">` still renders left-to-right
 *   and the attribute does nothing. THE CLASS MUST GO WITH THE MODE.
 *
 * That is what the second assertion below exists for: a well-meaning change that adds
 * `dir="auto"` while keeping `.lat` would look correct in a diff, pass a type check, and
 * silently leave every Persian outlet on `/fa/media` rendering left-to-right again.
 *
 * The ISOLATION itself is not asserted, and deliberately: `unicode-bidi: isolate` comes
 * from the `.lat` rule in one mode and from the UA stylesheet in the other, and jsdom
 * applies neither — a test claiming to check it would be checking the two hooks above
 * twice. It was checked in a real browser instead; see `Lat`'s header for the numbers.
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Lat } from '../Lat';

describe('Lat', () => {
  it('forces LTR with the ported class by default — a phone number is always Latin', () => {
    const { container } = render(<Lat>{'+98 21 2612 4180'}</Lat>);
    const span = container.querySelector('span');

    expect(span?.className).toBe('lat');
    expect(span?.getAttribute('dir')).toBeNull();
  });

  it('takes dir="auto" and DROPS the class in `auto` mode', () => {
    const { container } = render(<Lat auto>{'همشهری معماری'}</Lat>);
    const span = container.querySelector('span');

    expect(span?.getAttribute('dir')).toBe('auto');
    // The whole point. `.lat` here would override the attribute and the mode would be a
    // no-op — see this file's header.
    expect(span?.className).toBe('');
  });
});
