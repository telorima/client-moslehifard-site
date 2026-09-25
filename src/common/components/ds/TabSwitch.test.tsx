import { render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { describe, expect, it } from 'vitest';
import { TabSwitch, TabSwitchItem } from './TabSwitch';

describe('TabSwitch', () => {
  it('has no axe violations as a group of links, one of them current', async () => {
    const { container } = render(
      <TabSwitch aria-label="Language">
        <TabSwitchItem asChild active>
          <a href="https://example.com/en">EN</a>
        </TabSwitchItem>
        <TabSwitchItem asChild>
          <a href="https://example.com/fa" lang="fa">
            فا
          </a>
        </TabSwitchItem>
      </TabSwitch>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('is a named group, not a tablist it has no panels for', () => {
    render(
      <TabSwitch aria-label="Language">
        <TabSwitchItem>EN</TabSwitchItem>
      </TabSwitch>,
    );
    expect(screen.getByRole('group', { name: 'Language' })).toBeInTheDocument();
    expect(screen.queryByRole('tablist')).toBeNull();
  });

  it('marks only the active segment current, on the element that acts', () => {
    render(
      <TabSwitch aria-label="Language">
        <TabSwitchItem asChild active>
          <a href="https://example.com/en">EN</a>
        </TabSwitchItem>
        <TabSwitchItem asChild>
          <a href="https://example.com/fa">FA</a>
        </TabSwitchItem>
      </TabSwitch>,
    );
    expect(screen.getByRole('link', { name: 'EN' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('link', { name: 'FA' })).not.toHaveAttribute('aria-current');
  });

  it('asChild renders the link itself as the control, with no button around it', () => {
    const { container } = render(
      <TabSwitch aria-label="Language">
        <TabSwitchItem asChild>
          <a href="https://example.com/fa" className="magnet">
            FA
          </a>
        </TabSwitchItem>
      </TabSwitch>,
    );
    expect(container.querySelector('button')).toBeNull();
    // The caller's class and the control's layout classes are MERGED onto the link.
    expect(screen.getByRole('link', { name: 'FA' }).className).toContain('magnet');
    expect(screen.getByRole('link', { name: 'FA' }).className).toContain('px-2.5');
  });

  it('puts the colour on the segment, where an unlayered `a { color: inherit }` cannot beat it', () => {
    render(
      <TabSwitch aria-label="Language">
        <TabSwitchItem asChild active>
          <a href="https://example.com/en">EN</a>
        </TabSwitchItem>
      </TabSwitch>,
    );
    const link = screen.getByRole('link', { name: 'EN' });
    expect(link.parentElement?.className).toContain('text-s-0');
    expect(link.className).not.toContain('text-s-0');
  });

  it('defaults a plain item to type="button"', () => {
    render(
      <TabSwitch aria-label="View">
        <TabSwitchItem>Grid</TabSwitchItem>
      </TabSwitch>,
    );
    expect(screen.getByRole('button', { name: 'Grid' })).toHaveAttribute('type', 'button');
  });

  it('announce="pressed" makes every item a toggle button and none of them current', async () => {
    const { container } = render(
      <TabSwitch aria-label="Theme">
        <TabSwitchItem announce="pressed">Light</TabSwitchItem>
        <TabSwitchItem announce="pressed" active>
          Dark
        </TabSwitchItem>
      </TabSwitch>,
    );
    const light = screen.getByRole('button', { name: 'Light' });
    const dark = screen.getByRole('button', { name: 'Dark' });
    expect(light).toHaveAttribute('aria-pressed', 'false');
    expect(dark).toHaveAttribute('aria-pressed', 'true');
    expect(dark).not.toHaveAttribute('aria-current');
    expect(await axe(container)).toHaveNoViolations();
  });

  it('keeps aria-pressed off the default, link-style switch', () => {
    render(
      <TabSwitch aria-label="Language">
        <TabSwitchItem asChild active>
          <a href="https://example.com/en">EN</a>
        </TabSwitchItem>
      </TabSwitch>,
    );
    expect(screen.getByRole('link', { name: 'EN' })).not.toHaveAttribute('aria-pressed');
  });
});
