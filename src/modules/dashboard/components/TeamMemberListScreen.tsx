// src/modules/dashboard/components/TeamMemberListScreen.tsx
/**
 * `/dashboard/team` (prompt 23) — the people in the "Team" accordion under the portrait on
 * `/about`: a name and an optional role in both languages, and a photograph.
 *
 * The fact labels' screen (`FactLabelListScreen`), with a photograph: a create form at the
 * top, then one row per member — a thumbnail, both names, an "On the site" checkbox, an
 * inline edit, a delete and a drag handle. The order here is the order `/about` shows, so a
 * drag is a change to the public page, and the action purges it.
 */
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Checkbox } from '@/common/components/ds';
import { mediaUrl } from '@/common/constants/uploads';
import type { TeamMemberRow } from '@/common/schemas/team-member';
import {
  createTeamMemberAction,
  deleteTeamMemberAction,
  moveTeamMemberAction,
  setTeamMemberVisibilityAction,
  updateTeamMemberAction,
} from '../actions/team-member-actions';
import {
  EMPTY_TEAM_MEMBER,
  TEAM_MEMBER_FIELDS,
  teamMemberFormSchema,
  toTeamMemberFormValues,
  type TeamMemberFormValues,
} from '../schemas/team-member-form';
import { RecordForm } from './RecordForm';
import { DeleteRecordDialog } from './DeleteRecordDialog';
import { LocaleFieldPair } from './LocaleFieldPair';
import { ImageUploadField } from './ImageUploadField';
import { SortableDragHandle, SortableList } from './SortableList';
import { useDashboardIntl } from '../i18n/DashboardIntlProvider';

export interface TeamMemberListScreenProps {
  /** Every member, hidden ones included, in `sortOrder`. From `listTeamMemberRows`. */
  members: readonly TeamMemberRow[];
}

export function TeamMemberListScreen({ members }: TeamMemberListScreenProps) {
  const { tr } = useDashboardIntl();

  return (
    <div className="flex max-w-[64rem] flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-fs-xl tracking-tight-kavan text-t-hi uppercase">{tr('Team')}</h1>
        <p className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
          team_members ·{' '}
          {tr(members.length === 1 ? '{count} member' : '{count} members', {
            count: members.length,
          })}
        </p>
        <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
          {tr(
            'The people in the Team section under the portrait on /about, in this order. Each has a name, an optional role and a photograph; a member with no photograph shows the placeholder picture. Clear “On the site” to take someone off the page without deleting them.',
          )}
        </p>
      </header>

      <CreateMember />

      <ul className="flex flex-col">
        <SortableList<number>
          id="team-member-order"
          variant="item"
          itemNoun={tr('member')}
          commit={{ to: 'server', action: moveTeamMemberAction }}
          items={members.map(member => ({
            id: member.id,
            name: member.nameEn,
            className: 'flex flex-col gap-3 border-t border-rule py-3',
            children: <MemberRow member={member} />,
          }))}
        />
        {members.length === 0 && (
          <li className="border-t border-rule py-3 text-fs-xs text-t-xlo">
            {tr('No team members yet. Add the first one above.')}
          </li>
        )}
      </ul>
    </div>
  );
}

/* ── One member ───────────────────────────────────────────────────────────────── */

/** A member's contents. No `<li>` of its own: `SortableList` owns the element and its drag ref. */
function MemberRow({ member }: { member: TeamMemberRow }) {
  const router = useRouter();
  const { tr } = useDashboardIntl();
  const [editing, setEditing] = useState(false);
  const [visibilityError, setVisibilityError] = useState<string | null>(null);

  const toggleVisible = async (next: boolean) => {
    setVisibilityError(null);
    const result = await setTeamMemberVisibilityAction({ id: member.id, visible: next });
    if (result.ok) {
      router.refresh();
      return;
    }
    setVisibilityError(
      result.status === 401
        ? tr('Your session has expired. Reload the page and sign in again.')
        : tr('That did not save. Try again.'),
    );
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="relative size-12 shrink-0 overflow-hidden border border-rule bg-s-1">
          {member.image ? (
            /* A plain <img>, for the reason `ImageUploadField`'s preview gives: an admin
               thumbnail behind a login does not earn an optimizer re-encode. Decorative —
               the name beside it says who it is. */
            // eslint-disable-next-line @next/next/no-img-element -- admin-only thumbnail; see above
            <img src={mediaUrl(member.image)} alt="" className="size-full object-cover" />
          ) : (
            <span className="flex size-full items-center justify-center text-fs-xs text-t-xlo">
              —
            </span>
          )}
        </span>
        <span className="flex min-w-[10rem] flex-1 flex-col">
          <span className="text-fs-sm tracking-flat-kavan text-t-hi">{member.nameEn}</span>
          {member.roleEn && <span className="text-fs-xs text-t-lo">{member.roleEn}</span>}
        </span>
        {/* Its own direction and language, as `FactLabelListScreen` prints a Persian label. */}
        <span dir="rtl" lang="fa" className="flex min-w-[10rem] flex-1 flex-col">
          <span className="text-fs-sm text-t-md">{member.nameFa}</span>
          {member.roleFa && <span className="text-fs-xs text-t-lo">{member.roleFa}</span>}
        </span>

        <div className="flex items-center gap-3">
          <Checkbox
            checked={member.visible}
            onCheckedChange={next => void toggleVisible(next === true)}
            label={<span className="text-fs-xs text-t-lo">{tr('On the site')}</span>}
            aria-label={tr('Show {name} on the site', { name: member.nameEn })}
          />
          <Button variant="ghost" size="sm" onClick={() => setEditing(value => !value)}>
            {editing ? tr('Close') : tr('Edit')}
          </Button>
          <DeleteRecordDialog
            recordName={member.nameEn}
            recordKind={tr('team member')}
            onConfirm={() => deleteTeamMemberAction(member.id)}
            onDeleted={() => router.refresh()}
            trigger={
              <Button variant="ghost" size="sm">
                {tr('Delete')}
              </Button>
            }
          />
          <SortableDragHandle />
        </div>
      </div>

      {visibilityError && (
        <p role="alert" className="text-fs-xs text-danger">
          {visibilityError}
        </p>
      )}

      {editing && (
        <div className="border-s-2 border-rule ps-4">
          <RecordForm<TeamMemberFormValues, void>
            resolver={zodResolver(teamMemberFormSchema)}
            defaultValues={toTeamMemberFormValues(member)}
            fields={TEAM_MEMBER_FIELDS}
            submitLabel={tr('Save member')}
            successMessage={tr('Saved. /about already shows it, in both languages.')}
            resetToSubmitted
            onSave={values => updateTeamMemberAction({ id: member.id, ...values })}
            onSaved={() => {
              setEditing(false);
              router.refresh();
            }}
          >
            <MemberFields />
          </RecordForm>
        </div>
      )}
    </>
  );
}

/* ── Adding a member ──────────────────────────────────────────────────────────── */

function CreateMember() {
  const router = useRouter();
  const { tr } = useDashboardIntl();

  return (
    <section className="flex flex-col gap-3 border border-rule p-4">
      <h2 className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
        {tr('Add a team member')}
      </h2>
      <RecordForm<TeamMemberFormValues, { id: number }>
        resolver={zodResolver(teamMemberFormSchema)}
        defaultValues={EMPTY_TEAM_MEMBER}
        fields={TEAM_MEMBER_FIELDS}
        submitLabel={tr('Add member')}
        successMessage={tr('Added, last in the list. /about already shows them.')}
        allowPristine
        onSave={values => createTeamMemberAction(values)}
        onSaved={() => router.refresh()}
      >
        <MemberFields />
      </RecordForm>
    </section>
  );
}

/** The fields of one member: the two pairs, the photograph and its description. */
function MemberFields() {
  const { tr } = useDashboardIntl();
  return (
    <div className="flex flex-col gap-6">
      <LocaleFieldPair<TeamMemberFormValues> label={tr('Name')} en="nameEn" fa="nameFa" required />
      <LocaleFieldPair<TeamMemberFormValues>
        label={tr('Role')}
        en="roleEn"
        fa="roleFa"
        description={tr('Optional. Shown under the name, in a lighter grey.')}
      />
      <ImageUploadField<TeamMemberFormValues>
        name="image"
        label={tr('Photograph')}
        itemLabel={tr('photograph')}
        description={tr(
          'Shown square, cropped from the centre. A click on it opens the photograph whole.',
        )}
      />
      <LocaleFieldPair<TeamMemberFormValues>
        label={tr('Photograph description')}
        en="imageAltEn"
        fa="imageAltFa"
        requiredWithImage="image"
        description={tr(
          'What the photograph shows — read aloud in place of it. Required once there is a photograph.',
        )}
      />
    </div>
  );
}
