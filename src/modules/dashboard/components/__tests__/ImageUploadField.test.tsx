/**
 * `ImageUploadField`'s built-in preview (prompt 34): with an empty value and a
 * `fallbackPreview` it shows that picture, labelled, and offers "Replace"; the form value
 * stays `''`; with a stored value it shows the upload instead.
 */
import { render, screen } from '@testing-library/react';
import { useForm, useWatch } from 'react-hook-form';
import { describe, expect, it } from 'vitest';
import { Form } from '@/common/components/form';
import { DashboardIntlProvider } from '../../i18n/DashboardIntlProvider';
import { ImageUploadField } from '../ImageUploadField';

const PATH = '2026/08/0123456789abcdef0123456789abcdef.jpg';
const BANNER = { src: '/banners/projects.webp', label: 'Built-in banner' };

function Harness({ value = '', withBanner = true }: { value?: string; withBanner?: boolean }) {
  const form = useForm<{ coverImage: string }>({ defaultValues: { coverImage: value } });
  const current = useWatch({ control: form.control, name: 'coverImage' });
  return (
    <DashboardIntlProvider locale="en">
      <Form {...form}>
        <form noValidate>
          <ImageUploadField<{ coverImage: string }>
            name="coverImage"
            label="Column picture"
            itemLabel="picture"
            fallbackPreview={withBanner ? BANNER : undefined}
          />
          <output data-testid="value">{JSON.stringify(current)}</output>
        </form>
      </Form>
    </DashboardIntlProvider>
  );
}

const previewSources = (container: HTMLElement) =>
  [...container.querySelectorAll('img')].map(img => img.getAttribute('src'));

describe('ImageUploadField fallbackPreview', () => {
  it('shows the built-in picture and its label while the value is empty', () => {
    const { container } = render(<Harness />);
    expect(previewSources(container)).toEqual([BANNER.src]);
    expect(screen.getByText(BANNER.label)).toBeInTheDocument();
    expect(screen.getByText('Replace picture')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument();
  });

  it('keeps the form value empty while the banner shows', () => {
    render(<Harness />);
    expect(screen.getByTestId('value')).toHaveTextContent('""');
  });

  it('shows the upload, not the banner, once there is a stored value', () => {
    const { container } = render(<Harness value={PATH} />);
    expect(previewSources(container)).toEqual([`/api/media/${PATH}`]);
    expect(screen.queryByText(BANNER.label)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument();
  });

  it('is unchanged without a fallbackPreview', () => {
    const { container } = render(<Harness withBanner={false} />);
    expect(container.querySelectorAll('img')).toHaveLength(0);
    expect(screen.getByText('No picture')).toBeInTheDocument();
    expect(screen.getByText('Choose picture')).toBeInTheDocument();
  });
});
