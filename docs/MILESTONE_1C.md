# Milestone 1C — Free plan recovery

## Verified recovery point

On 2026-12-19 at 17:09:23.939637 UTC the signed-in Yamaha SQL editor exported a single read-only statement snapshot. PostgreSQL encrypted it with the local OpenPGP recipient and AES-256 before download. No hosted data, schema or migration history changed. The export works without a database password. It is an application snapshot with selected Auth data, not a complete PostgreSQL dump.

- File `%USERPROFILE%\YamahaBackups\yamaha-20261219.gpg`, 45,040 bytes. The original CSV in Downloads also contains ciphertext.
- SHA-256 `C45C3A1B56ABC6C71F8227775826F1AF537F7469C240F9107CFFA0966988011F`. Keep an independently trusted copy of each digest. Anyone with the public key can encrypt a file.
- The first isolated restore took 83.5 seconds including cleanup. The verifier rejected a wrong digest. The CSV decoder reproduced the recorded digest.
- PostgreSQL 17.12 ran in single-user mode without a network listener. A fresh cluster used the 16 reviewed schema files from commit `3551db6` and a local definition of the extra legacy rate-limit table. No SQL from the snapshot ran. Never replay the historical aliases against the hosted project. See [the ledger review](MILESTONE_1B.md).
- Each of the 22 public tables matched its original JSONB rows including duplicates. Checks covered enabled RLS on 22 tables, validated constraints, enabled user triggers and the service notice sequence. Sequence reads can move independently of a statement snapshot. Reconcile the high-water mark before resuming writes.
- The complete exported users, identities and 16 ledger rows matched in local holding tables. Auth used a stub and no login was attempted. Public catalog metadata including functions, policies, triggers and indexes is archived for comparison. Exact privilege and policy parity, the legacy rate-limit helper and hosted Auth behavior remain untested.
- MFA factors and Storage objects counted zero. No file contents, sessions, refresh tokens, project configuration, secrets, external services or complete managed schemas are covered. A changed table list, migration count, MFA or Storage usage requires scope review. Review column changes even for empty tables.

## Repeat on the provisioned Windows account

Use Python 3, PowerShell 7, Git for Windows GnuPG and the checksum-verified portable PostgreSQL binaries in `%LOCALAPPDATA%\YamahaDR\pgsql\bin`. Keep the vault and `%APPDATA%\YamahaRecovery` restricted to the owner. The public recipient file is `recipient-v2.gpg`. The generator checks its pinned digest. Primary fingerprint `F59A6F66696261ED667002BFB9F66ED94AB109D9`.

1. From the repository root run `python -B tools/recovery/export.py`. Copy only the generated SELECT into the signed-in Yamaha SQL editor. Verify the project reference in the dashboard matches `ckbqnhgvdbakwdpveepe` before running it. The project field is a label supplied by the generator. Download the single encrypted result as CSV. Reject missing, truncated or unexpected results.
2. Run `python -B tools/recovery/archive.py "<absolute path to downloaded CSV>"`. This creates a new candidate in the vault and runs verification. Accept only a successful exit with the verification and cleanup message. Record the snapshot UTC, path, digest, duration and operator separately. Preserve the previous good copy on any failure. Check for remaining restricted `isolated-*` folders after interruptions. They may contain plaintext. Use an encrypted disk for drills.
3. For this recovery point, extract the accompanying recovery kit to a private folder or use the reviewed working tree. From its root run the following in PowerShell.

```powershell
python -B tools/recovery/verify.py "$HOME/YamahaBackups/yamaha-20261219.gpg" C45C3A1B56ABC6C71F8227775826F1AF537F7469C240F9107CFFA0966988011F
```

The verifier always removes the test cluster on normal exit. It has no live restore mode. The kit contains scripts, schema files and instructions only. Protect it from tampering and review scripts before execution.

## Operating plan pending owner assignment

Manual exports daily and before releases target at most 24 hours of loss. No scheduler is active. Escalate missed or failed runs to the project owner immediately and hold releases until a fresh verified copy exists. Propose seven daily and four weekly verified copies subject to retention approval. Rehearse monthly and after schema changes. No automatic deletion. Target four hours for full recovery pending a measured hosted drill.

The local archive survives Supabase loss. Windows protects the key passphrase with CurrentUser DPAPI. Loss of this profile could make every copy unreadable. Before release, have the owner copy ciphertext and the kit to approved independent storage, separately escrow the protected private key and working unlock material in an approved vault, then prove recovery from a second device. Copying the DPAPI file alone is insufficient. Never place keys or customer exports in Git, chat or ticket attachments.

## Incident procedure

1. The owner authorizes containment. Pause incoming writes and outbound jobs, preserve incident evidence and record the last known good deployment and snapshot. Quantify the gap since export. Obtain separate approval for any changes to hosted systems.
2. Rehearse the selected archive offline first. For an approved isolated Supabase target follow the [Supabase recovery guide](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) for managed service requirements. This custom export needs a reviewed importer. Do not feed it to a SQL restore command.
3. Reconcile extensions, roles, grants, RLS policies, legacy table and helper, Auth configuration and schema history. Restore identities with original IDs using a supported process, then dependent application rows in verifier order with duplicate side effects suppressed. Validate counts, row equality, foreign keys, counters and sequences. Reconcile post-snapshot transactions with the owner.
4. With outbound delivery disabled, test login and role isolation, customer history, service, invoices and payments against the isolated target. Verify the last good Vercel deployment against the recovered schema. Record elapsed time and data loss. Stop on discrepancies.
5. Only after explicit approval, switch application configuration, validate health and reopen writes gradually. If checks fail, keep writes paused, revert to a compatible known-good deployment and safe database target, then reconcile any intervening writes before retrying. A deployment rollback cannot restore lost rows.
