'use client';

import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react';
import ActionFeedback from '../ActionFeedback';
import { statusLabel } from '../statusLabels';
import Modal from './Modal';
import CustomerActivity from './CustomerActivity';
import styles from './OwnerDashboard.module.css';
import {
  getOwnerCustomerProfileAction,
  searchOwnerCustomersAction,
  type OwnerCustomerProfileResult,
  type OwnerCustomerSearchResult,
} from './customer-actions';

type Props = {
  configured: boolean;
  formatDate: (value: string) => string;
};

export default function CustomerDirectorySection({ configured, formatDate }: Props) {
  const searchInputId = useId();
  const [queryInput, setQueryInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [listPending, setListPending] = useState(false);
  const [listResult, setListResult] = useState<OwnerCustomerSearchResult | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [profilePending, setProfilePending] = useState(false);
  const [profileResult, setProfileResult] = useState<OwnerCustomerProfileResult | null>(null);
  const listRequestIdRef = useRef(0);
  const profileRequestIdRef = useRef(0);
  const profileOpenerRef = useRef<HTMLButtonElement | null>(null);

  const runSearch = useCallback(async (rawQuery: string, page: number) => {
    if (!configured) return;
    const trimmed = rawQuery.trim();
    const requestId = ++listRequestIdRef.current;
    setListPending(true);
    setListResult((prev) =>
      prev ? { ...prev, error: undefined, code: undefined, referenceId: undefined } : prev,
    );
    try {
      const result = await searchOwnerCustomersAction({ query: trimmed, page });
      if (requestId !== listRequestIdRef.current) return;
      setActiveQuery(trimmed);
      setListResult(result);
    } catch {
      if (requestId !== listRequestIdRef.current) return;
      setActiveQuery(trimmed);
      setListResult({
        items: [],
        page,
        pageSize: 25,
        totalCount: 0,
        hasNextPage: false,
        hasPrevPage: false,
        error: 'Customer directory is unavailable. Please try again.',
        code: 'unavailable',
      });
    } finally {
      if (requestId === listRequestIdRef.current) setListPending(false);
    }
  }, [configured]);

  useEffect(() => {
    if (configured) void runSearch('', 1);
    return () => {
      listRequestIdRef.current += 1;
      profileRequestIdRef.current += 1;
    };
  }, [configured, runSearch]);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (listPending) return;
    const trimmed = queryInput.trim();
    setQueryInput(trimmed);
    void runSearch(trimmed, 1);
  }

  function handleClearSearch() {
    if (listPending) return;
    setQueryInput('');
    void runSearch('', 1);
  }

  function closeProfileModal() {
    const opener = profileOpenerRef.current;
    profileOpenerRef.current = null;
    profileRequestIdRef.current += 1;
    setSelectedCustomerId(null);
    setProfilePending(false);
    setProfileResult(null);
    requestAnimationFrame(() => {
      if (opener?.isConnected) opener.focus();
    });
  }

  async function openCustomerProfile(customerId: string, opener: HTMLButtonElement) {
    profileOpenerRef.current = opener;
    const requestId = ++profileRequestIdRef.current;
    setSelectedCustomerId(customerId);
    setProfilePending(true);
    setProfileResult(null);
    try {
      const result = await getOwnerCustomerProfileAction(customerId);
      if (requestId !== profileRequestIdRef.current) return;
      setProfileResult(result);
    } catch {
      if (requestId !== profileRequestIdRef.current) return;
      setProfileResult({
        customer: null,
        error: 'Customer profile is unavailable. Please try again.',
        code: 'unavailable',
      });
    } finally {
      if (requestId === profileRequestIdRef.current) setProfilePending(false);
    }
  }

  if (!configured) {
    return (
      <div className={styles.emptyState}>
        <span aria-hidden="true">◇</span>
        <h3>Customer directory unavailable</h3>
        <p>Configure the server-only management key to search registered customer accounts.</p>
      </div>
    );
  }

  const items = listResult?.items ?? [];
  const hasError = Boolean(listResult?.error);
  const start = items.length === 0 || !listResult ? 0 : (listResult.page - 1) * listResult.pageSize + 1;
  const end = items.length === 0 ? 0 : start + items.length - 1;

  return (
    <>
      <form className={styles.searchBox} onSubmit={handleSearchSubmit}>
        <label htmlFor={searchInputId}>Search customers</label>
        <input
          id={searchInputId}
          type="search"
          value={queryInput}
          onChange={(e) => setQueryInput(e.target.value)}
          maxLength={80}
          placeholder="Name, email or mobile…"
        />
        <button type="submit" className={styles.primaryButton} disabled={listPending}>
          {listPending ? 'Searching…' : 'Search'}
        </button>
        {(queryInput !== '' || activeQuery !== '') && (
          <button
            type="button"
            className={styles.subtleButton}
            onClick={handleClearSearch}
            disabled={listPending}
          >
            Clear
          </button>
        )}
      </form>

      {listPending && (
        <p className={styles.mutedNote} role="status" aria-live="polite">
          Loading customers…
        </p>
      )}

      <div className={styles.formFeedback} role="status" aria-live="polite">
        <ActionFeedback
          state={listResult ?? {}}
          classNames={{ error: styles.errorText, success: styles.successText }}
        />
      </div>

      {listResult && !hasError && items.length === 0 && !listPending && (
        <div className={styles.emptyState}>
          <span aria-hidden="true">◇</span>
          {listResult.totalCount === 0 && activeQuery === '' ? (
            <>
              <h3>No registered customers yet</h3>
              <p>Registered customer accounts will appear here.</p>
            </>
          ) : activeQuery !== '' && listResult.totalCount === 0 ? (
            <>
              <h3>No matching customers</h3>
              <p>No customer accounts matched your search.</p>
              <button
                type="button"
                className={styles.subtleButton}
                onClick={handleClearSearch}
              >
                Clear search
              </button>
            </>
          ) : (
            <>
              <h3>No customers on this page</h3>
              <p>Return to page 1 to view available customer accounts.</p>
              <button
                type="button"
                className={styles.subtleButton}
                onClick={() => void runSearch(activeQuery, 1)}
              >
                Back to page 1
              </button>
            </>
          )}
        </div>
      )}

      {items.length > 0 && (
        <div className={styles.tableWrap}>
          <table className={styles.dataTable}>
            <caption>Registered customer accounts</caption>
            <thead>
              <tr>
                <th scope="col">Customer</th>
                <th scope="col">Phone</th>
                <th scope="col">Status</th>
                <th scope="col">Joined</th>
                <th scope="col">Profile</th>
              </tr>
            </thead>
            <tbody>
              {items.map((customer) => {
                const statusKey = customer.is_active ? 'active' : 'inactive';
                return (
                  <tr key={customer.id}>
                    <td>
                      <strong>{customer.full_name || 'Name not provided'}</strong>
                      <small>{customer.email}</small>
                    </td>
                    <td>{customer.phone || 'Not provided'}</td>
                    <td>
                      <span className={styles.statusPill} data-status={statusKey}>
                        {statusLabel(statusKey)}
                      </span>
                    </td>
                    <td>{formatDate(customer.created_at)}</td>
                    <td>
                      <button
                        type="button"
                        className={styles.subtleButton}
                        onClick={(event) => void openCustomerProfile(customer.id, event.currentTarget)}
                      >
                        View profile
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {listResult && !hasError && (listResult.totalCount > 0 || listResult.hasPrevPage || listResult.hasNextPage) && (
        <div className={styles.paginationBar}>
          <span className={styles.mutedNote}>
            {items.length > 0
              ? `Showing ${start}–${end} of ${listResult.totalCount} · Page ${listResult.page}`
              : `Page ${listResult.page} · ${listResult.totalCount} total`}
          </span>
          <div className={styles.paginationActions}>
            <button
              type="button"
              className={styles.subtleButton}
              disabled={listPending || !listResult.hasPrevPage}
              onClick={() => void runSearch(activeQuery, listResult.page - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              className={styles.subtleButton}
              disabled={listPending || !listResult.hasNextPage}
              onClick={() => void runSearch(activeQuery, listResult.page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {selectedCustomerId !== null && (
        <Modal
          title="Customer profile"
          description="Read-only verified customer account profile"
          onClose={closeProfileModal}
        >
          {profilePending && (
            <p className={styles.mutedNote} role="status" aria-live="polite">
              Loading customer profile…
            </p>
          )}
          {!profilePending && profileResult?.error && (
            <div className={styles.formFeedback} role="status" aria-live="polite">
              <ActionFeedback
                state={profileResult}
                classNames={{ error: styles.errorText, success: styles.successText }}
              />
            </div>
          )}
          {!profilePending && !profileResult?.error && !profileResult?.customer && (
            <p className={styles.mutedNote} role="status">
              Customer profile is not available.
            </p>
          )}
          {!profilePending && profileResult?.customer && (
            <>
            <dl className={styles.detailList}>
              <div className={styles.detailItem}>
                <dt>Full name</dt>
                <dd>{profileResult.customer.full_name || 'Not provided'}</dd>
              </div>
              <div className={styles.detailItem}>
                <dt>Email</dt>
                <dd>{profileResult.customer.email}</dd>
              </div>
              <div className={styles.detailItem}>
                <dt>Phone</dt>
                <dd>{profileResult.customer.phone || 'Not provided'}</dd>
              </div>
              <div className={styles.detailItem}>
                <dt>Account status</dt>
                <dd>
                  <span
                    className={styles.statusPill}
                    data-status={profileResult.customer.is_active ? 'active' : 'inactive'}
                  >
                    {statusLabel(profileResult.customer.is_active ? 'active' : 'inactive')}
                  </span>
                </dd>
              </div>
              <div className={styles.detailItem}>
                <dt>Joined</dt>
                <dd>{formatDate(profileResult.customer.created_at)}</dd>
              </div>
              <div className={styles.detailItem}>
                <dt>Customer ID</dt>
                <dd>
                  <code>{profileResult.customer.id}</code>
                </dd>
              </div>
            </dl>
            <CustomerActivity
              key={profileResult.customer.id}
              customerId={profileResult.customer.id}
              formatDate={formatDate}
            />
            </>
          )}
        </Modal>
      )}
    </>
  );
}
