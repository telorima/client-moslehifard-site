// @vitest-environment node
/**
 * THE `team_members` READ (prompt 23): a row reads back whole, a hand-edited NULL does not
 * blank it, and the locale mapper refuses to show a photograph nobody described.
 *
 * The table is new, so no row predates a column — but `role_*` and the alt pair are the
 * optional half of a member, and a NULL there (a row written by hand) must read as "none"
 * rather than fail the parse and drop the member from `/about`.
 */
import { describe, expect, it } from 'vitest';
import { teamMemberRowSchema, toLocaleTeamMember } from '../team-member';

const PHOTO = '2026/09/0123456789abcdef0123456789abcdef.webp';

const stored = {
  id: 3,
  nameEn: 'Sara Ahmadi',
  nameFa: 'سارا احمدی',
  roleEn: 'Architect',
  roleFa: 'معمار',
  image: PHOTO,
  imageAltEn: 'Sara Ahmadi at her desk',
  imageAltFa: 'سارا احمدی پشت میزش',
  sortOrder: 0,
  visible: true,
  createdAt: new Date('2026-09-25'),
  updatedAt: new Date('2026-09-25'),
};

describe('teamMemberRowSchema', () => {
  it('reads a stored row back', () => {
    const row = teamMemberRowSchema.parse(stored);
    expect(row.image).toBe(PHOTO);
    expect(row.roleFa).toBe('معمار');
  });

  it('reads NULL in the optional columns as empty, not as a failed row', () => {
    const row = teamMemberRowSchema.parse({
      ...stored,
      roleEn: null,
      roleFa: null,
      imageAltEn: null,
      imageAltFa: null,
    });
    expect(row).toMatchObject({ roleEn: '', roleFa: '', imageAltEn: '', imageAltFa: '' });
  });

  it("reads '' — the column default — and a path /api/media would refuse as no photograph", () => {
    expect(teamMemberRowSchema.parse({ ...stored, image: '' }).image).toBeNull();
    expect(teamMemberRowSchema.parse({ ...stored, image: '../../etc/passwd' }).image).toBeNull();
    expect(teamMemberRowSchema.parse({ ...stored, image: null }).image).toBeNull();
  });
});

describe('toLocaleTeamMember', () => {
  it('picks the name, the role and the description in the rendered locale', () => {
    const row = teamMemberRowSchema.parse(stored);
    expect(toLocaleTeamMember(row, 'fa')).toEqual({
      id: 3,
      name: 'سارا احمدی',
      role: 'معمار',
      image: { path: PHOTO, alt: 'سارا احمدی پشت میزش', width: null, height: null },
    });
    expect(toLocaleTeamMember(row, 'en').name).toBe('Sara Ahmadi');
  });

  it('answers no photograph when this locale has no description of it', () => {
    const row = teamMemberRowSchema.parse({ ...stored, imageAltFa: '' });
    expect(toLocaleTeamMember(row, 'fa').image).toBeNull();
    expect(toLocaleTeamMember(row, 'en').image).not.toBeNull();
  });

  it('answers an empty role, trimmed, when there is none', () => {
    const row = teamMemberRowSchema.parse({ ...stored, roleEn: '  ' });
    expect(toLocaleTeamMember(row, 'en').role).toBe('');
  });
});
