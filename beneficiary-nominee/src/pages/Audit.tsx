import { useState } from 'react'
import { useData } from '../data/context'
import { useAuth } from '../auth/auth-context'
import { Icon } from '../components/Icon'
import {
  ErrorStatusBadge,
  NominationStatusBadge,
} from '../components/Badges'
import { Drawer } from '../components/Drawer'
import { Pagination } from '../components/Pagination'
import { useToast } from '../components/toast-context'
import { usePagination } from '../lib/pagination'
import { formatDate } from '../lib/format'
import { commentLines } from '../lib/comments'
import {
  isTaskNomination,
  nominationSchemeName,
} from '../lib/nominations'
import { scopedNominations } from '../lib/scope'
import type { Nomination } from '../data/types'

const commentPattern = /^\[([^\]]+)\]\s*(.*?)\s*\(([^)]+)\):\s*([\s\S]*)$/

interface AuditEntry {
  key: string
  nomination: Nomination
  timestamp: string
  sortTime: number
  actor: string
  role: string
  message: string
}

function buildEntries(nominations: Nomination[]): AuditEntry[] {
  return nominations.flatMap((nomination) =>
    commentLines(nomination.comments).map((line, index) => {
      const match = line.match(commentPattern)
      const timestamp = match?.[1] ?? nomination.modifiedDate
      const parsed = new Date(timestamp).getTime()
      const fallback = new Date(
        nomination.modifiedDate || nomination.submissionDate,
      ).getTime()
      return {
        key: `${nomination.id}-${index}`,
        nomination,
        timestamp: match?.[1] ?? formatDate(nomination.modifiedDate),
        sortTime: Number.isNaN(parsed) ? (Number.isNaN(fallback) ? 0 : fallback) : parsed,
        actor: match?.[2] || '—',
        role: match?.[3] || '—',
        message: match?.[4] || line,
      }
    }),
  )
}

export function AuditPage() {
  const { nominations, schemes, users, addNominationComment } = useData()
  const { role, profile } = useAuth()
  const { notify } = useToast()

  const [search, setSearch] = useState('')
  const [schemeId, setSchemeId] = useState('All')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [commentDraft, setCommentDraft] = useState('')
  const [busy, setBusy] = useState(false)

  const visibleNominations = scopedNominations(
    role,
    profile.email,
    nominations,
    users,
  )
  const entries = buildEntries(visibleNominations).sort(
    (left, right) => right.sortTime - left.sortTime,
  )

  const query = search.trim().toLowerCase()
  const filtered = entries.filter((entry) => {
    const matchesScheme =
      schemeId === 'All' || entry.nomination.schemeId === schemeId
    const matchesSearch =
      !query ||
      [
        entry.nomination.referenceNumber,
        entry.nomination.memberNumber,
        entry.nomination.memberName,
        nominationSchemeName(schemes, entry.nomination),
        entry.actor,
        entry.role,
        entry.message,
      ]
        .join(' ')
        .toLowerCase()
        .includes(query)
    return matchesScheme && matchesSearch
  })
  const pagination = usePagination(filtered.length)

  const selected =
    visibleNominations.find((item) => item.id === selectedId) ?? null
  const selectedEntries = selectedId
    ? entries.filter((entry) => entry.nomination.id === selectedId)
    : []
  const canComment =
    selected !== null &&
    isTaskNomination(selected) &&
    (role === 'Pension Adminstration' || role === 'Adminstration')

  const openEntry = (entry: AuditEntry) => {
    setSelectedId(entry.nomination.id)
    setCommentDraft('')
  }

  const closeDrawer = () => {
    setSelectedId(null)
    setCommentDraft('')
  }

  const handleAddComment = async () => {
    if (!selected || !commentDraft.trim()) return
    setBusy(true)
    try {
      await addNominationComment(
        selected.id,
        commentDraft,
        profile.name,
        role,
      )
      setCommentDraft('')
      notify('success', 'Comment saved', 'The nomination comments were updated.')
    } catch (error) {
      notify(
        'error',
        'Comment not saved',
        error instanceof Error ? error.message : 'Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page-stack">
      <header className="page-heading">
        <div>
          <h1 className="page-heading-title">Audit</h1>
          <p className="help">
            Review the comment and audit trail recorded against nominations.
          </p>
        </div>
      </header>

      <section className="panel">
        <div className="panel-header">
          <div className="panel-heading">
            <h2 className="panel-title">Comment trail</h2>
          </div>
          <div className="panel-actions">
            <span className="result-count">{entries.length} comments</span>
          </div>
        </div>

        <div className="toolbar" style={{ marginBottom: 16 }}>
          <div className="search-field">
            <Icon name="search" size={15} className="search-icon" />
            <input
              type="search"
              className="search-input"
              placeholder="Search reference, member, scheme, actor or comment"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                pagination.setPage(1)
              }}
              aria-label="Search audit trail"
            />
          </div>
          <select
            className="filter-select"
            value={schemeId}
            onChange={(event) => {
              setSchemeId(event.target.value)
              pagination.setPage(1)
            }}
            aria-label="Filter by scheme"
          >
            <option value="All">All schemes</option>
            {schemes.map((scheme) => (
              <option key={scheme.id} value={scheme.id}>
                {scheme.name}
              </option>
            ))}
          </select>
          <div className="toolbar-actions">
            <span className="result-count">
              {filtered.length} of {entries.length} comments
            </span>
          </div>
        </div>

        {filtered.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Nomination</th>
                  <th>Scheme</th>
                  <th>Actor</th>
                  <th>Comment</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((entry, index) => (
                  <tr
                    key={entry.key}
                    className={`is-clickable${
                      pagination.isVisible(index) ? '' : ' is-page-hidden'
                    }`}
                    onClick={() => openEntry(entry)}
                  >
                    <td>{entry.timestamp}</td>
                    <td>
                      <span className="cell-strong">
                        {entry.nomination.referenceNumber ||
                          `Nomination ${entry.nomination.id}`}
                      </span>
                      <span className="cell-muted">
                        {entry.nomination.memberName}
                      </span>
                    </td>
                    <td>
                      {nominationSchemeName(schemes, entry.nomination)}
                    </td>
                    <td>
                      <span className="cell-strong">{entry.actor}</span>
                      <span className="cell-muted">{entry.role}</span>
                    </td>
                    <td>{entry.message}</td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="row-button"
                          aria-label={`View audit trail for ${
                            entry.nomination.referenceNumber ||
                            entry.nomination.id
                          }`}
                          title="View audit trail"
                          onClick={(event) => {
                            event.stopPropagation()
                            openEntry(entry)
                          }}
                        >
                          <Icon name="eye" size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <span className="empty-icon">
              <Icon name="activity" size={20} />
            </span>
            <p className="empty-title">No comments recorded</p>
            <p className="empty-text">
              Comments added during validation and endorsement will appear
              here.
            </p>
          </div>
        )}

        <Pagination
          page={pagination.page}
          pageCount={pagination.pageCount}
          pageSize={pagination.pageSize}
          totalItems={filtered.length}
          start={pagination.start}
          end={pagination.end}
          onPageChange={pagination.setPage}
          onPageSizeChange={pagination.setPageSize}
          itemLabel="comments"
        />
      </section>

      <Drawer
        open={Boolean(selected)}
        onClose={closeDrawer}
        eyebrow="Audit trail"
        title={
          selected
            ? `Reference ${selected.referenceNumber || selected.id}`
            : 'Audit trail'
        }
        subtitle={
          selected
            ? `${selected.memberName} · ${nominationSchemeName(
                schemes,
                selected,
              )}`
            : undefined
        }
        footer={
          <button
            type="button"
            className="button button-secondary"
            onClick={closeDrawer}
          >
            Close
          </button>
        }
      >
        {selected ? (
          <>
            <section className="drawer-section">
              <p className="drawer-section-title">Nomination</p>
              <div className="detail-grid">
                <div className="detail-item">
                  <p className="detail-label">Member number</p>
                  <p className="detail-value">
                    {selected.memberNumber || '—'}
                  </p>
                </div>
                <div className="detail-item">
                  <p className="detail-label">Scheme</p>
                  <p className="detail-value">
                    {nominationSchemeName(schemes, selected)}
                  </p>
                </div>
                <div className="detail-item">
                  <p className="detail-label">Status</p>
                  <p className="detail-value">
                    <NominationStatusBadge status={selected.status} />
                  </p>
                </div>
                <div className="detail-item">
                  <p className="detail-label">Errors</p>
                  <p className="detail-value">
                    <ErrorStatusBadge status={selected.errorStatus} />
                  </p>
                </div>
              </div>
            </section>

            <section className="drawer-section">
              <p className="drawer-section-title">
                Comments ({selectedEntries.length})
              </p>
              {selectedEntries.length ? (
                <div className="timeline">
                  {selectedEntries.map((entry) => (
                    <div className="workflow-step" key={entry.key}>
                      <span className="workflow-marker">
                        <Icon name="info" size={15} />
                      </span>
                      <div className="workflow-body">
                        <p className="workflow-title">
                          {entry.actor} · {entry.role}
                        </p>
                        <p className="workflow-text">{entry.message}</p>
                        <p className="cell-muted">{entry.timestamp}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="help">No comments recorded yet.</p>
              )}
            </section>

            {canComment ? (
              <section className="drawer-section">
                <p className="drawer-section-title">Add comment</p>
                <div className="field">
                  <label className="label" htmlFor="audit-comment">
                    Follow-up note
                  </label>
                  <textarea
                    id="audit-comment"
                    className="textarea"
                    rows={3}
                    value={commentDraft}
                    onChange={(event) => setCommentDraft(event.target.value)}
                    placeholder="Record review notes, follow-up actions, or other comments."
                  />
                </div>
                <div className="form-actions">
                  <button
                    type="button"
                    className="button button-secondary button-small"
                    disabled={busy || !commentDraft.trim()}
                    onClick={() => void handleAddComment()}
                  >
                    {busy ? 'Saving…' : 'Save comment'}
                  </button>
                </div>
              </section>
            ) : null}
          </>
        ) : null}
      </Drawer>
    </div>
  )
}
